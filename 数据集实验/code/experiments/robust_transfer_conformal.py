"""Few-shot robust transfer-conformal threshold calibration.

This script is intentionally separate from ``adaptive_threshold.py``.  It
keeps the same CNN reconstruction-error pipeline, but replaces the target
``mean + 3*std`` rule with a robust transfer-conformal threshold:

1. Learn the upper-tail shape from source-condition healthy validation errors.
2. Estimate target-condition location and scale from a few healthy errors with
   the median and MAD.
3. Shrink the noisy target MAD towards the source MAD according to the number
   of target calibration samples.
4. Transfer the finite-sample conformal source-tail quantile to the target
   condition.

For source healthy errors E_s and target calibration errors E_t:

    z_s = (E_s - median(E_s)) / MAD(E_s)
    q_s = conformal_quantile(z_s, 1 - alpha)
    lambda_n = n_t / (n_t + shrinkage_c)
    MAD_mix = lambda_n * MAD(E_t) + (1 - lambda_n) * MAD(E_s)
    threshold = median(E_t) + q_s * MAD_mix

The conformal rank is ``ceil((n_source + 1) * (1 - alpha))``.  The target
calibration pool and the healthy evaluation set are temporally separated so
that calibration windows are not reused when computing evaluation metrics.

Environment variables:
    DATASET_DIR             processed dataset directory
    OUTPUT_DIR              result directory
    EXPERIMENTS             comma-separated experiments (default: 12 cross tasks)
    CALIBRATION_SIZES       default: 5,10,20,50,100
    N_REPEATS               default: 5
    ALPHA                   target upper-tail probability, default: 0.00135
    SHRINKAGE_C             shrinkage strength c, default: 20
    CALIBRATION_POOL_FRACTION
                            leading healthy fraction reserved for calibration,
                            default: 0.20
    STRIDE                  sliding-window stride, default: 15
    MODEL_SEED              CNN training seed, default: 42
    MAX_EPOCHS              default: 100
    PATIENCE                early-stopping patience, default: 10
    BATCH_SIZE              default: 32
    FORCE_RECOMPUTE         1 ignores cached reconstruction errors

Quick run:
    EXPERIMENTS=g1to2 CALIBRATION_SIZES=5,20 N_REPEATS=2 \
      python -u code/experiments/robust_transfer_conformal.py
"""

import json
import math
import os
import random
import sys
from dataclasses import dataclass

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import torch
import torch.nn as nn
import torch.nn.functional as F
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from torch.utils.data import DataLoader


SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "..", ".."))
CODE_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
sys.path.insert(0, CODE_DIR)

from sliding_window_dataset import SlidingWindowDataset
from metric_plot_utils import save_metric_pair_figures


SIGMA_K = 3.0
CROSS_EXPERIMENTS = [
    "g1to2",
    "g1to3",
    "g1to4",
    "g2to1",
    "g2to3",
    "g2to4",
    "g3to1",
    "g3to2",
    "g3to4",
    "g4to1",
    "g4to2",
    "g4to3",
]


def _env_int_list(name, default):
    raw = os.environ.get(name)
    if not raw:
        return list(default)
    values = [int(item.strip()) for item in raw.split(",") if item.strip()]
    if not values:
        raise ValueError(f"{name} must contain at least one integer")
    return values


def _env_experiments():
    raw = os.environ.get("EXPERIMENTS")
    if not raw:
        return list(CROSS_EXPERIMENTS)
    experiments = [item.strip() for item in raw.split(",") if item.strip()]
    if not experiments:
        raise ValueError("EXPERIMENTS must contain at least one experiment")
    return experiments


@dataclass(frozen=True)
class Config:
    dataset_dir: str
    output_dir: str
    experiments: tuple
    calibration_sizes: tuple
    n_repeats: int
    alpha: float
    shrinkage_c: float
    calibration_pool_fraction: float
    stride: int
    model_seed: int
    max_epochs: int
    patience: int
    batch_size: int
    force_recompute: bool


def load_config():
    config = Config(
        dataset_dir=os.path.abspath(
            os.environ.get(
                "DATASET_DIR",
                os.path.join(PROJECT_ROOT, "dataset", "processed"),
            )
        ),
        output_dir=os.path.abspath(
            os.environ.get(
                "OUTPUT_DIR",
                os.path.join(
                    PROJECT_ROOT,
                    "results",
                    "reproduction",
                    "robust_transfer_conformal",
                ),
            )
        ),
        experiments=tuple(_env_experiments()),
        calibration_sizes=tuple(
            sorted(set(_env_int_list("CALIBRATION_SIZES", [5, 10, 20, 50, 100])))
        ),
        n_repeats=int(os.environ.get("N_REPEATS", 5)),
        alpha=float(os.environ.get("ALPHA", 0.00135)),
        shrinkage_c=float(os.environ.get("SHRINKAGE_C", 20.0)),
        calibration_pool_fraction=float(
            os.environ.get("CALIBRATION_POOL_FRACTION", 0.20)
        ),
        stride=int(os.environ.get("STRIDE", 15)),
        model_seed=int(os.environ.get("MODEL_SEED", 42)),
        max_epochs=int(os.environ.get("MAX_EPOCHS", 100)),
        patience=int(os.environ.get("PATIENCE", 10)),
        batch_size=int(os.environ.get("BATCH_SIZE", 32)),
        force_recompute=os.environ.get("FORCE_RECOMPUTE", "0") == "1",
    )
    validate_config(config)
    return config


def validate_config(config):
    if not 0.0 < config.alpha < 1.0:
        raise ValueError("ALPHA must be between 0 and 1")
    if config.shrinkage_c <= 0:
        raise ValueError("SHRINKAGE_C must be positive")
    if not 0.0 < config.calibration_pool_fraction < 1.0:
        raise ValueError("CALIBRATION_POOL_FRACTION must be between 0 and 1")
    if min(config.calibration_sizes) < 2:
        raise ValueError("Every calibration size must be at least 2")
    if config.n_repeats < 1:
        raise ValueError("N_REPEATS must be at least 1")
    if min(config.stride, config.max_epochs, config.patience, config.batch_size) < 1:
        raise ValueError("STRIDE, MAX_EPOCHS, PATIENCE and BATCH_SIZE must be positive")


def set_random_seed(seed):
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(seed)


class CNNAutoEncoder(nn.Module):
    """CNN autoencoder retained from the original adaptive-threshold script."""

    def __init__(self, n_features, channels=(64, 32, 16), kernel=7):
        super().__init__()
        encoder = []
        in_channels = n_features
        for channels_out in channels:
            encoder.extend(
                [
                    nn.Conv1d(
                        in_channels,
                        channels_out,
                        kernel,
                        padding=kernel // 2,
                    ),
                    nn.BatchNorm1d(channels_out),
                    nn.ReLU(),
                    nn.MaxPool1d(2),
                ]
            )
            in_channels = channels_out
        self.encoder = nn.Sequential(*encoder)

        decoder = []
        reverse_channels = list(reversed(channels))
        for index, channels_in in enumerate(reverse_channels[:-1]):
            channels_out = reverse_channels[index + 1]
            decoder.extend(
                [
                    nn.ConvTranspose1d(
                        channels_in,
                        channels_out,
                        kernel,
                        stride=2,
                        padding=kernel // 2,
                        output_padding=1,
                    ),
                    nn.BatchNorm1d(channels_out),
                    nn.ReLU(),
                ]
            )
        self.decoder = nn.Sequential(*decoder)
        self.final = nn.Conv1d(
            channels[0], n_features, kernel, padding=kernel // 2
        )

    def forward(self, x):
        time_steps = x.shape[1]
        encoded = self.encoder(x.transpose(1, 2))
        decoded = self.decoder(encoded)
        output = self.final(decoded).transpose(1, 2)
        if output.shape[1] > time_steps:
            output = output[:, :time_steps, :]
        elif output.shape[1] < time_steps:
            output = F.pad(output, (0, 0, 0, time_steps - output.shape[1]))
        return output


def load_experiment_data(config, experiment):
    path = os.path.join(config.dataset_dir, f"{experiment}.npz")
    if not os.path.exists(path):
        raise FileNotFoundError(f"Dataset not found: {path}")
    return np.load(path)


def make_datasets(data, stride):
    """Build source healthy train/validation and target test datasets."""
    window_size = int(data["window_size"])

    train_mask = data["y_train"] == 0
    source_train_x = data["X_train"][train_mask]
    source_train_y = data["y_train"][train_mask]
    source_train = SlidingWindowDataset(
        source_train_x,
        source_train_y,
        [(0, len(source_train_x))],
        window_size,
        stride,
    )

    validation_mask = data["y_val"] == 0
    source_validation_x = data["X_val"][validation_mask]
    source_validation_y = data["y_val"][validation_mask]
    source_validation = SlidingWindowDataset(
        source_validation_x,
        source_validation_y,
        [(0, len(source_validation_x))],
        window_size,
        stride,
    )

    target_test = SlidingWindowDataset(
        data["X_test"],
        data["y_test"],
        data["test_boundaries"],
        window_size,
        stride,
    )
    return source_train, source_validation, target_test, window_size


def make_loader(dataset, config, shuffle=False):
    return DataLoader(
        dataset,
        batch_size=config.batch_size,
        shuffle=shuffle,
        num_workers=0,
        pin_memory=torch.cuda.is_available(),
    )


def train_model(model, train_dataset, validation_dataset, config, device):
    train_loader = make_loader(train_dataset, config, shuffle=True)
    validation_loader = make_loader(validation_dataset, config)
    optimizer = torch.optim.Adam(model.parameters(), lr=0.001)
    scheduler = torch.optim.lr_scheduler.ReduceLROnPlateau(
        optimizer, patience=5, factor=0.5
    )

    best_validation_loss = float("inf")
    best_state = None
    epochs_without_improvement = 0

    for epoch in range(config.max_epochs):
        model.train()
        train_loss_sum = 0.0
        train_count = 0
        for batch_x, _ in train_loader:
            batch_x = batch_x.to(device, non_blocking=True)
            optimizer.zero_grad()
            loss = F.mse_loss(model(batch_x), batch_x)
            loss.backward()
            optimizer.step()
            train_loss_sum += loss.item() * len(batch_x)
            train_count += len(batch_x)

        model.eval()
        validation_losses = []
        with torch.no_grad():
            for batch_x, _ in validation_loader:
                batch_x = batch_x.to(device, non_blocking=True)
                errors = F.mse_loss(
                    model(batch_x), batch_x, reduction="none"
                ).mean(dim=(1, 2))
                validation_losses.append(errors.cpu().numpy())
        validation_loss = float(np.concatenate(validation_losses).mean())
        scheduler.step(validation_loss)

        if validation_loss < best_validation_loss:
            best_validation_loss = validation_loss
            best_state = {
                name: value.detach().cpu().clone()
                for name, value in model.state_dict().items()
            }
            epochs_without_improvement = 0
        else:
            epochs_without_improvement += 1

        if epoch == 0 or (epoch + 1) % 10 == 0:
            train_loss = train_loss_sum / max(1, train_count)
            print(
                f"  Epoch {epoch:>3d}: "
                f"train_loss={train_loss:.6f}, val_mse={validation_loss:.6f}"
            )
        if epochs_without_improvement >= config.patience:
            print(f"  Early stopping at epoch {epoch}")
            break

    if best_state is None:
        raise RuntimeError("Training did not produce a valid model state")
    model.load_state_dict(best_state)
    return model


@torch.no_grad()
def reconstruction_errors(model, dataset, config, device):
    model.eval()
    errors = []
    labels = []
    for batch_x, batch_y in make_loader(dataset, config):
        batch_x = batch_x.to(device, non_blocking=True)
        batch_errors = F.mse_loss(
            model(batch_x), batch_x, reduction="none"
        ).mean(dim=(1, 2))
        errors.append(batch_errors.cpu().numpy())
        labels.append(batch_y.numpy())
    return np.concatenate(errors), np.concatenate(labels)


def error_cache_path(config, experiment):
    cache_dir = os.path.join(config.output_dir, "error_cache")
    os.makedirs(cache_dir, exist_ok=True)
    filename = (
        f"{experiment}_cnn_seed{config.model_seed}_stride{config.stride}.npz"
    )
    return os.path.join(cache_dir, filename)


def get_source_and_target_errors(config, experiment, device):
    """Train the source model once, then return source and target errors."""
    cache_path = error_cache_path(config, experiment)
    if os.path.exists(cache_path) and not config.force_recompute:
        cached = np.load(cache_path)
        print(f"  Loaded reconstruction-error cache: {cache_path}")
        return (
            cached["source_errors"],
            cached["target_errors"],
            cached["target_labels"],
            int(cached["window_size"]),
        )

    data = load_experiment_data(config, experiment)
    source_train, source_validation, target_test, window_size = make_datasets(
        data, config.stride
    )
    n_features = data["X_train"].shape[1]
    print(
        f"  Source healthy windows: train={len(source_train)}, "
        f"validation={len(source_validation)}; target test={len(target_test)}"
    )

    set_random_seed(config.model_seed)
    model = CNNAutoEncoder(n_features).to(device)
    model = train_model(
        model, source_train, source_validation, config, device
    )
    source_errors, source_labels = reconstruction_errors(
        model, source_validation, config, device
    )
    if np.any(source_labels != 0):
        raise RuntimeError("Source calibration errors must all be healthy")
    target_errors, target_labels = reconstruction_errors(
        model, target_test, config, device
    )

    np.savez_compressed(
        cache_path,
        source_errors=source_errors,
        target_errors=target_errors,
        target_labels=target_labels,
        window_size=np.array(window_size),
    )
    print(f"  Saved reconstruction-error cache: {cache_path}")
    return source_errors, target_errors, target_labels, window_size


def robust_median_mad(values):
    """Return median and Gaussian-consistent MAD (1.4826 * raw MAD)."""
    values = np.asarray(values, dtype=np.float64)
    if values.ndim != 1 or len(values) == 0:
        raise ValueError("MAD input must be a non-empty one-dimensional array")
    median = float(np.median(values))
    raw_mad = float(np.median(np.abs(values - median)))
    mad = 1.4826 * raw_mad
    return median, mad


def positive_scale(scale, reference_values):
    """Numerical floor only; it does not replace MAD with a non-robust scale."""
    reference_values = np.asarray(reference_values, dtype=np.float64)
    floor = max(
        np.finfo(np.float64).eps,
        np.finfo(np.float64).eps * max(1.0, float(np.max(np.abs(reference_values)))),
    )
    return max(float(scale), floor)


def conformal_upper_quantile(scores, alpha):
    """Finite-sample corrected upper conformal quantile and its 1-based rank."""
    scores = np.asarray(scores, dtype=np.float64)
    if scores.ndim != 1 or len(scores) == 0:
        raise ValueError("Conformal scores must be a non-empty 1-D array")
    if not 0.0 < alpha < 1.0:
        raise ValueError("alpha must be between 0 and 1")

    rank = int(math.ceil((len(scores) + 1) * (1.0 - alpha)))
    if rank > len(scores):
        raise ValueError(
            "The source calibration set is too small for this ALPHA: "
            f"n={len(scores)}, alpha={alpha}, required rank={rank}."
        )
    quantile = float(np.partition(scores, rank - 1)[rank - 1])
    return quantile, rank


def source_tail_statistics(source_errors, alpha):
    """Robustly standardize source errors and estimate their conformal tail."""
    source_median, source_mad = robust_median_mad(source_errors)
    source_mad = positive_scale(source_mad, source_errors)
    source_scores = (source_errors - source_median) / source_mad
    source_tail_quantile, conformal_rank = conformal_upper_quantile(
        source_scores, alpha
    )
    return {
        "source_median": source_median,
        "source_mad": source_mad,
        "source_tail_quantile": source_tail_quantile,
        "source_conformal_rank": conformal_rank,
        "n_source": len(source_errors),
    }


def robust_transfer_conformal_threshold(
    source_tail, target_calibration_errors, shrinkage_c
):
    """Compute the proposed few-shot robust transfer-conformal threshold."""
    target_median, target_mad = robust_median_mad(target_calibration_errors)
    target_mad = positive_scale(target_mad, target_calibration_errors)
    n_target = len(target_calibration_errors)

    shrinkage_weight = n_target / (n_target + shrinkage_c)
    mixed_mad = (
        shrinkage_weight * target_mad
        + (1.0 - shrinkage_weight) * source_tail["source_mad"]
    )
    threshold = (
        target_median
        + source_tail["source_tail_quantile"] * mixed_mad
    )
    return {
        "threshold": float(threshold),
        "target_median": target_median,
        "target_mad": target_mad,
        "shrinkage_weight": float(shrinkage_weight),
        "mixed_mad": float(mixed_mad),
    }


def source_three_sigma_threshold(source_errors):
    return float(
        np.mean(source_errors) + SIGMA_K * np.std(source_errors)
    )


def target_three_sigma_threshold(target_calibration_errors):
    return float(
        np.mean(target_calibration_errors)
        + SIGMA_K * np.std(target_calibration_errors)
    )


def build_target_protocol(
    target_labels,
    calibration_sizes,
    calibration_pool_fraction,
    window_size,
    stride,
):
    """Create temporally separated target calibration and evaluation regions."""
    healthy_indices = np.flatnonzero(target_labels == 0)
    if len(healthy_indices) < 2:
        raise ValueError("Target test set needs at least two healthy windows")

    max_calibration_size = max(calibration_sizes)
    pool_size = max(
        max_calibration_size,
        int(math.ceil(len(healthy_indices) * calibration_pool_fraction)),
    )
    guard_windows = max(0, int(math.ceil(window_size / stride)) - 1)
    if pool_size + guard_windows >= len(healthy_indices):
        raise ValueError(
            "Not enough target healthy windows for a disjoint calibration "
            "pool and evaluation set. Reduce CALIBRATION_SIZES or "
            "CALIBRATION_POOL_FRACTION."
        )

    calibration_candidates = healthy_indices[:pool_size]
    excluded_healthy = healthy_indices[: pool_size + guard_windows]
    evaluation_mask = np.ones(len(target_labels), dtype=bool)
    evaluation_mask[excluded_healthy] = False

    evaluation_labels = target_labels[evaluation_mask]
    if not np.any(evaluation_labels == 0) or not np.any(evaluation_labels > 0):
        raise ValueError("Evaluation split must contain healthy and fault windows")
    return (
        calibration_candidates,
        evaluation_mask,
        pool_size,
        guard_windows,
    )


def compute_metrics(labels, errors, threshold):
    y_true = (labels > 0).astype(np.int64)
    y_pred = (errors > threshold).astype(np.int64)
    matrix = confusion_matrix(y_true, y_pred, labels=[0, 1])
    true_negative, false_positive, false_negative, true_positive = matrix.ravel()
    return {
        "accuracy": float(accuracy_score(y_true, y_pred)),
        "precision": float(precision_score(y_true, y_pred, zero_division=0)),
        "recall": float(recall_score(y_true, y_pred, zero_division=0)),
        "f1": float(f1_score(y_true, y_pred, zero_division=0)),
        "auc": float(roc_auc_score(y_true, errors)),
        "fpr": float(false_positive / max(1, false_positive + true_negative)),
        "fnr": float(false_negative / max(1, false_negative + true_positive)),
    }


def result_row(
    experiment,
    method,
    calibration_size,
    seed,
    threshold_details,
    source_tail,
    metrics,
    config,
    pool_size,
    guard_windows,
    n_evaluation,
):
    row = {
        "experiment": experiment,
        "method": method,
        "calib_size": calibration_size,
        "seed": seed,
        "alpha": config.alpha,
        "shrinkage_c": config.shrinkage_c,
        "threshold": threshold_details["threshold"],
        "source_median": source_tail["source_median"],
        "source_mad": source_tail["source_mad"],
        "source_tail_quantile": source_tail["source_tail_quantile"],
        "source_conformal_rank": source_tail["source_conformal_rank"],
        "n_source": source_tail["n_source"],
        "target_median": threshold_details.get("target_median", np.nan),
        "target_mad": threshold_details.get("target_mad", np.nan),
        "shrinkage_weight": threshold_details.get(
            "shrinkage_weight", np.nan
        ),
        "mixed_mad": threshold_details.get("mixed_mad", np.nan),
        "calibration_pool_size": pool_size,
        "guard_windows": guard_windows,
        "n_evaluation": n_evaluation,
    }
    row.update(metrics)
    return row


def evaluate_experiment(config, experiment, device):
    source_errors, target_errors, target_labels, window_size = (
        get_source_and_target_errors(config, experiment, device)
    )
    source_tail = source_tail_statistics(source_errors, config.alpha)
    (
        calibration_candidates,
        evaluation_mask,
        pool_size,
        guard_windows,
    ) = build_target_protocol(
        target_labels,
        config.calibration_sizes,
        config.calibration_pool_fraction,
        window_size,
        config.stride,
    )
    evaluation_errors = target_errors[evaluation_mask]
    evaluation_labels = target_labels[evaluation_mask]

    print(
        f"  Source tail: median={source_tail['source_median']:.6f}, "
        f"MAD={source_tail['source_mad']:.6f}, "
        f"q_conf={source_tail['source_tail_quantile']:.4f}, "
        f"rank={source_tail['source_conformal_rank']}/{source_tail['n_source']}"
    )
    print(
        f"  Target protocol: calibration_pool={pool_size}, "
        f"guard={guard_windows}, evaluation={len(evaluation_labels)} "
        f"(healthy={(evaluation_labels == 0).sum()}, "
        f"fault={(evaluation_labels > 0).sum()})"
    )

    source_threshold = source_three_sigma_threshold(source_errors)
    rows = []
    for calibration_size in config.calibration_sizes:
        if calibration_size > len(calibration_candidates):
            print(
                f"  Calib={calibration_size}: insufficient calibration "
                f"candidates ({len(calibration_candidates)})"
            )
            continue

        proposed_results = []
        target_sigma_results = []
        for seed in range(config.n_repeats):
            rng = np.random.RandomState(seed)
            calibration_indices = rng.choice(
                calibration_candidates,
                size=calibration_size,
                replace=False,
            )
            target_calibration_errors = target_errors[calibration_indices]

            proposed = robust_transfer_conformal_threshold(
                source_tail,
                target_calibration_errors,
                config.shrinkage_c,
            )
            proposed_metrics = compute_metrics(
                evaluation_labels,
                evaluation_errors,
                proposed["threshold"],
            )
            proposed_results.append(proposed_metrics)
            rows.append(
                result_row(
                    experiment,
                    "robust_transfer_conformal",
                    calibration_size,
                    seed,
                    proposed,
                    source_tail,
                    proposed_metrics,
                    config,
                    pool_size,
                    guard_windows,
                    len(evaluation_labels),
                )
            )

            target_median, target_mad = robust_median_mad(
                target_calibration_errors
            )
            target_sigma = {
                "threshold": target_three_sigma_threshold(
                    target_calibration_errors
                ),
                "target_median": target_median,
                "target_mad": target_mad,
            }
            target_sigma_metrics = compute_metrics(
                evaluation_labels,
                evaluation_errors,
                target_sigma["threshold"],
            )
            target_sigma_results.append(target_sigma_metrics)
            rows.append(
                result_row(
                    experiment,
                    "target_3sigma",
                    calibration_size,
                    seed,
                    target_sigma,
                    source_tail,
                    target_sigma_metrics,
                    config,
                    pool_size,
                    guard_windows,
                    len(evaluation_labels),
                )
            )

            source_details = {"threshold": source_threshold}
            source_metrics = compute_metrics(
                evaluation_labels,
                evaluation_errors,
                source_threshold,
            )
            rows.append(
                result_row(
                    experiment,
                    "source_3sigma",
                    calibration_size,
                    seed,
                    source_details,
                    source_tail,
                    source_metrics,
                    config,
                    pool_size,
                    guard_windows,
                    len(evaluation_labels),
                )
            )

        proposed_fpr = np.mean([item["fpr"] for item in proposed_results])
        proposed_f1 = np.mean([item["f1"] for item in proposed_results])
        target_sigma_fpr = np.mean(
            [item["fpr"] for item in target_sigma_results]
        )
        print(
            f"  Calib={calibration_size:>3d}: "
            f"proposed FPR={proposed_fpr:.4f}, F1={proposed_f1:.4f}; "
            f"target-3sigma FPR={target_sigma_fpr:.4f}"
        )
    return rows


def make_summary(results):
    metrics = ["threshold", "accuracy", "precision", "recall", "f1", "auc", "fpr", "fnr"]
    summary = (
        results.groupby(["calib_size", "method"], as_index=False, sort=True)[metrics]
        .agg(["mean", "std"])
        .reset_index()
    )
    summary.columns = [
        "_".join(str(part) for part in column if part).rstrip("_")
        if isinstance(column, tuple)
        else column
        for column in summary.columns
    ]
    return summary.sort_values(["calib_size", "method"], ignore_index=True)


def save_plot(results, output_path):
    methods = [
        ("source_3sigma", "Source 3-sigma", "#7f8c8d"),
        ("target_3sigma", "Target 3-sigma", "#e67e22"),
        (
            "robust_transfer_conformal",
            "Robust transfer conformal",
            "#2980b9",
        ),
    ]
    figure, axes = plt.subplots(1, 2, figsize=(13, 5))
    for metric, axis, title in [
        ("fpr", axes[0], "False Positive Rate"),
        ("f1", axes[1], "F1 Score"),
    ]:
        for method, label, color in methods:
            subset = results[results["method"] == method]
            grouped = subset.groupby("calib_size")[metric].agg(["mean", "std"])
            if grouped.empty:
                continue
            axis.errorbar(
                grouped.index,
                grouped["mean"],
                yerr=grouped["std"].fillna(0.0),
                marker="o",
                capsize=4,
                linewidth=2,
                label=label,
                color=color,
            )
        axis.set_xlabel("Target healthy calibration samples")
        axis.set_ylabel(metric.upper())
        axis.set_title(title)
        axis.set_ylim(-0.03, 1.03)
        axis.grid(alpha=0.3)
        axis.legend()
    figure.tight_layout()
    figure.savefig(output_path, dpi=160)
    plt.close(figure)


def save_config(config):
    config_path = os.path.join(config.output_dir, "run_config.json")
    serializable = {
        key: list(value) if isinstance(value, tuple) else value
        for key, value in config.__dict__.items()
    }
    serializable["sigma_k"] = SIGMA_K
    with open(config_path, "w", encoding="utf-8") as file:
        json.dump(serializable, file, ensure_ascii=False, indent=2)


def main():
    config = load_config()
    os.makedirs(config.output_dir, exist_ok=True)
    save_config(config)

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Device: {device}")
    print(f"Dataset dir: {config.dataset_dir}")
    print(f"Output dir: {config.output_dir}")
    print(f"Experiments: {', '.join(config.experiments)}")
    print(
        f"Calibration sizes: {list(config.calibration_sizes)}, "
        f"repeats={config.n_repeats}, alpha={config.alpha}, "
        f"shrinkage_c={config.shrinkage_c}, stride={config.stride}"
    )

    all_rows = []
    for experiment in config.experiments:
        print(f"\n{'=' * 64}\nExperiment: {experiment}")
        all_rows.extend(evaluate_experiment(config, experiment, device))

    results = pd.DataFrame(all_rows)
    results_path = os.path.join(
        config.output_dir, "robust_transfer_conformal_results.csv"
    )
    results.to_csv(results_path, index=False)

    summary = make_summary(results)
    summary_path = os.path.join(
        config.output_dir, "robust_transfer_conformal_summary.csv"
    )
    summary.to_csv(summary_path, index=False)

    plot_path = os.path.join(
        config.output_dir, "robust_transfer_conformal.png"
    )
    save_plot(results, plot_path)
    metric_plot_paths = save_metric_pair_figures(
        results=results,
        output_dir=config.output_dir,
        filename_stem="robust_transfer_conformal",
        styles=[
            ("source_3sigma", "Source 3-sigma", "#7f8c8d"),
            ("target_3sigma", "Target 3-sigma", "#e67e22"),
            (
                "robust_transfer_conformal",
                "Robust transfer conformal",
                "#2980b9",
            ),
        ],
        xlabel="Target healthy calibration samples",
    )

    print("\n" + "=" * 64)
    print("SUMMARY: cross-condition threshold calibration")
    print("=" * 64)
    display_columns = [
        "method",
        "calib_size",
        "fpr_mean",
        "fpr_std",
        "f1_mean",
        "f1_std",
        "accuracy_mean",
    ]
    print(summary[display_columns].to_string(index=False, float_format="%.4f"))
    print(f"\nSaved: {results_path}")
    print(f"Saved: {summary_path}")
    print(f"Saved: {plot_path}")
    print(f"Saved: {metric_plot_paths['fnr_auc']}")
    print(f"Saved: {metric_plot_paths['accuracy_precision']}")
    print("Done.")


if __name__ == "__main__":
    main()

"""Few-shot target-condition model adaptation with fixed 3-sigma thresholds.

This independent experiment compares three pipelines under the same target
healthy support set and the same disjoint evaluation set:

1. source_model_target_3sigma
   Train a CNN autoencoder only on source-condition healthy data.  Keep the
   model fixed and estimate a target threshold from a few target healthy
   reconstruction errors:

       threshold = mean(target support errors) + 3 * std(...)

2. fewshot_adapted_target_3sigma
   Start from exactly the same source model, then fine-tune it with the few
   target healthy windows.  Each target mini-batch is accompanied by a source
   healthy replay mini-batch to reduce catastrophic forgetting.  Estimate the
   same mean+3sigma threshold again, now from errors produced by the adapted
   model.

3. fewshot_adapted_weighted_mixed_3sigma
   Use the same adapted model as method 2, but estimate its threshold from
   a domain-balanced mixture of source healthy validation errors and target
   healthy support errors.  Each domain has 50% total weight regardless of
   its number of windows:

       weight_source = weight_target = 0.5
       threshold = weighted_mean + 3 * weighted_std

   Target support samples therefore affect both model adaptation and the
   weighted mixed-domain threshold.

The target support/calibration pool is temporally separated from the final
evaluation region by a guard interval.  Consequently, no target window used
for model adaptation or threshold estimation is counted in evaluation
metrics.

Important statistical note:
    The adapted method uses the target support windows both for fine-tuning
    and for estimating its threshold.  Its threshold is therefore an
    in-sample engineering calibration, not a conformal guarantee.  The final
    evaluation remains strictly disjoint, so the reported detection metrics
    are still out-of-sample.  For a formal conformal study, use a second,
    independent target calibration set after adaptation.

Environment variables:
    DATASET_DIR, OUTPUT_DIR, EXPERIMENTS, CALIBRATION_SIZES, N_REPEATS,
    CALIBRATION_POOL_FRACTION, STRIDE, MODEL_SEED, MAX_EPOCHS, PATIENCE,
    BATCH_SIZE, FORCE_RECOMPUTE

    ADAPT_EPOCHS          fine-tuning epochs, default: 20
    ADAPT_LR              fine-tuning learning rate, default: 0.0001
    SOURCE_REPLAY_WEIGHT  source replay loss weight, default: 0.5
    FREEZE_BATCHNORM      1 freezes BatchNorm statistics during adaptation

Quick run:
    EXPERIMENTS=g1to2 CALIBRATION_SIZES=5,10,20,50,100 N_REPEATS=5 \
    FORCE_RECOMPUTE=1 \
      python -u code/experiments/fewshot_target_adaptation.py
"""

import copy
import json
import os
from dataclasses import dataclass, replace

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import torch
import torch.nn as nn
import torch.nn.functional as F
from torch.utils.data import DataLoader, Subset

import robust_transfer_conformal as rtc
from metric_plot_utils import save_metric_pair_figures


SIGMA_K = 3.0
SOURCE_DOMAIN_WEIGHT = 0.5
TARGET_DOMAIN_WEIGHT = 0.5
METHOD_ORDER = [
    "source_model_target_3sigma",
    "fewshot_adapted_target_3sigma",
    "fewshot_adapted_weighted_mixed_3sigma",
]


@dataclass(frozen=True)
class AdaptConfig:
    base: rtc.Config
    adapt_epochs: int
    adapt_lr: float
    source_replay_weight: float
    freeze_batchnorm: bool


def load_config():
    base = rtc.load_config()
    if "OUTPUT_DIR" not in os.environ:
        base = replace(
            base,
            output_dir=os.path.join(
                rtc.PROJECT_ROOT,
                "results",
                "reproduction",
                "fewshot_target_adaptation_all12",
            ),
        )
    config = AdaptConfig(
        base=base,
        adapt_epochs=int(os.environ.get("ADAPT_EPOCHS", 20)),
        adapt_lr=float(os.environ.get("ADAPT_LR", 0.0001)),
        source_replay_weight=float(
            os.environ.get("SOURCE_REPLAY_WEIGHT", 0.5)
        ),
        freeze_batchnorm=os.environ.get("FREEZE_BATCHNORM", "1") == "1",
    )
    if config.adapt_epochs < 1:
        raise ValueError("ADAPT_EPOCHS must be at least 1")
    if config.adapt_lr <= 0.0:
        raise ValueError("ADAPT_LR must be positive")
    if config.source_replay_weight < 0.0:
        raise ValueError("SOURCE_REPLAY_WEIGHT cannot be negative")
    return config


def model_cache_path(config, experiment):
    cache_dir = os.path.join(config.base.output_dir, "model_cache")
    os.makedirs(cache_dir, exist_ok=True)
    filename = (
        f"{experiment}_cnn_seed{config.base.model_seed}_"
        f"stride{config.base.stride}.pt"
    )
    return os.path.join(cache_dir, filename)


def prepare_source_model(config, experiment, device):
    """Build datasets and train or load the common source CNN model."""
    data = rtc.load_experiment_data(config.base, experiment)
    source_train, source_validation, target_test, window_size = (
        rtc.make_datasets(data, config.base.stride)
    )
    n_features = int(data["X_train"].shape[1])
    cache_path = model_cache_path(config, experiment)

    rtc.set_random_seed(config.base.model_seed)
    model = rtc.CNNAutoEncoder(n_features).to(device)
    if os.path.exists(cache_path) and not config.base.force_recompute:
        state = torch.load(
            cache_path,
            map_location="cpu",
            weights_only=True,
        )
        model.load_state_dict(state)
        print(f"  Loaded source-model cache: {cache_path}")
    else:
        print(
            f"  Source healthy windows: train={len(source_train)}, "
            f"validation={len(source_validation)}; "
            f"target test={len(target_test)}"
        )
        model = rtc.train_model(
            model,
            source_train,
            source_validation,
            config.base,
            device,
        )
        torch.save(
            {
                name: value.detach().cpu()
                for name, value in model.state_dict().items()
            },
            cache_path,
        )
        print(f"  Saved source-model cache: {cache_path}")

    return (
        model,
        source_train,
        source_validation,
        target_test,
        window_size,
        n_features,
    )


def make_seeded_loader(dataset, batch_size, shuffle, seed):
    generator = torch.Generator()
    generator.manual_seed(seed)
    return DataLoader(
        dataset,
        batch_size=min(batch_size, max(1, len(dataset))),
        shuffle=shuffle,
        num_workers=0,
        pin_memory=torch.cuda.is_available(),
        generator=generator,
    )


def freeze_batchnorm_statistics(model):
    for module in model.modules():
        if isinstance(module, nn.modules.batchnorm._BatchNorm):
            module.eval()


def adapt_model(
    source_model,
    source_train,
    target_test,
    support_indices,
    config,
    device,
    seed,
):
    """Fine-tune a source model with target support plus source replay."""
    rtc.set_random_seed(seed)
    model = copy.deepcopy(source_model).to(device)
    target_support = Subset(
        target_test,
        [int(index) for index in support_indices],
    )
    target_loader = make_seeded_loader(
        target_support,
        config.base.batch_size,
        shuffle=True,
        seed=seed,
    )
    source_loader = make_seeded_loader(
        source_train,
        config.base.batch_size,
        shuffle=True,
        seed=seed + 1,
    )
    optimizer = torch.optim.Adam(model.parameters(), lr=config.adapt_lr)

    final_target_loss = float("nan")
    final_source_loss = float("nan")
    for _ in range(config.adapt_epochs):
        model.train()
        if config.freeze_batchnorm:
            freeze_batchnorm_statistics(model)
        source_iterator = iter(source_loader)
        target_loss_sum = 0.0
        source_loss_sum = 0.0
        batch_count = 0

        for target_x, _ in target_loader:
            try:
                source_x, _ = next(source_iterator)
            except StopIteration:
                source_iterator = iter(source_loader)
                source_x, _ = next(source_iterator)

            target_x = target_x.to(device, non_blocking=True)
            source_x = source_x.to(device, non_blocking=True)
            optimizer.zero_grad()

            target_loss = F.mse_loss(model(target_x), target_x)
            source_loss = F.mse_loss(model(source_x), source_x)
            loss = (
                target_loss
                + config.source_replay_weight * source_loss
            )
            loss.backward()
            optimizer.step()

            target_loss_sum += float(target_loss.detach().cpu())
            source_loss_sum += float(source_loss.detach().cpu())
            batch_count += 1

        final_target_loss = target_loss_sum / max(1, batch_count)
        final_source_loss = source_loss_sum / max(1, batch_count)

    return model, final_target_loss, final_source_loss


@torch.no_grad()
def errors_for_indices(model, dataset, indices, config, device):
    subset = Subset(dataset, [int(index) for index in indices])
    errors, labels = rtc.reconstruction_errors(
        model,
        subset,
        config.base,
        device,
    )
    return errors, labels


def threshold_details(errors):
    errors = np.asarray(errors, dtype=np.float64)
    if errors.ndim != 1 or len(errors) < 2:
        raise ValueError("At least two calibration errors are required")
    mean = float(errors.mean())
    std = float(errors.std())
    return {
        "threshold": mean + SIGMA_K * std,
        "target_mean": mean,
        "target_std": std,
    }


def weighted_mixed_threshold_details(source_errors, target_errors):
    """Return an equal-domain-weight mean+3sigma threshold.

    The variance is the weighted mixture variance, including both within-
    domain variance and the between-domain mean difference.
    """
    source_errors = np.asarray(source_errors, dtype=np.float64)
    target_errors = np.asarray(target_errors, dtype=np.float64)
    if (
        source_errors.ndim != 1
        or target_errors.ndim != 1
        or len(source_errors) < 2
        or len(target_errors) < 2
    ):
        raise ValueError(
            "Source and target calibration errors must each contain "
            "at least two values"
        )

    source_mean = float(source_errors.mean())
    target_mean = float(target_errors.mean())
    source_variance = float(source_errors.var())
    target_variance = float(target_errors.var())

    mixed_mean = (
        SOURCE_DOMAIN_WEIGHT * source_mean
        + TARGET_DOMAIN_WEIGHT * target_mean
    )
    mixed_variance = (
        SOURCE_DOMAIN_WEIGHT
        * (source_variance + (source_mean - mixed_mean) ** 2)
        + TARGET_DOMAIN_WEIGHT
        * (target_variance + (target_mean - mixed_mean) ** 2)
    )
    mixed_std = float(np.sqrt(max(0.0, mixed_variance)))
    return {
        "threshold": mixed_mean + SIGMA_K * mixed_std,
        "target_mean": mixed_mean,
        "target_std": mixed_std,
        "source_component_mean": source_mean,
        "source_component_std": float(np.sqrt(source_variance)),
        "target_component_mean": target_mean,
        "target_component_std": float(np.sqrt(target_variance)),
        "source_domain_weight": SOURCE_DOMAIN_WEIGHT,
        "target_domain_weight": TARGET_DOMAIN_WEIGHT,
    }


def result_row(
    experiment,
    method,
    calibration_size,
    seed,
    threshold,
    metrics,
    protocol,
    config,
    adaptation_losses=None,
    threshold_reference="target_support",
    threshold_n_source=0,
    threshold_n_target=None,
):
    adaptation_losses = adaptation_losses or {}
    is_adapted = method.startswith("fewshot_adapted_")
    if threshold_n_target is None:
        threshold_n_target = calibration_size
    row = {
        "experiment": experiment,
        "method": method,
        "calib_size": calibration_size,
        "seed": seed,
        "threshold": threshold["threshold"],
        "target_mean": threshold["target_mean"],
        "target_std": threshold["target_std"],
        "threshold_reference": threshold_reference,
        "threshold_n_source": int(threshold_n_source),
        "threshold_n_target": int(threshold_n_target),
        "source_component_mean": threshold.get(
            "source_component_mean", np.nan
        ),
        "source_component_std": threshold.get(
            "source_component_std", np.nan
        ),
        "target_component_mean": threshold.get(
            "target_component_mean", np.nan
        ),
        "target_component_std": threshold.get(
            "target_component_std", np.nan
        ),
        "source_domain_weight": threshold.get(
            "source_domain_weight", np.nan
        ),
        "target_domain_weight": threshold.get(
            "target_domain_weight", np.nan
        ),
        "adapt_epochs": (
            config.adapt_epochs
            if is_adapted
            else 0
        ),
        "adapt_lr": (
            config.adapt_lr
            if is_adapted
            else np.nan
        ),
        "source_replay_weight": (
            config.source_replay_weight
            if is_adapted
            else np.nan
        ),
        "adapt_target_loss": adaptation_losses.get(
            "target_loss", np.nan
        ),
        "adapt_source_loss": adaptation_losses.get(
            "source_loss", np.nan
        ),
        "calibration_pool_size": protocol["pool_size"],
        "guard_windows": protocol["guard_windows"],
        "n_evaluation": protocol["n_evaluation"],
        "n_evaluation_healthy": protocol["n_evaluation_healthy"],
        "n_evaluation_fault": protocol["n_evaluation_fault"],
    }
    row.update(metrics)
    return row


def evaluate_experiment(config, experiment, device):
    (
        source_model,
        source_train,
        source_validation,
        target_test,
        window_size,
        _,
    ) = prepare_source_model(config, experiment, device)

    source_target_errors, target_labels = rtc.reconstruction_errors(
        source_model,
        target_test,
        config.base,
        device,
    )
    (
        calibration_candidates,
        evaluation_mask,
        pool_size,
        guard_windows,
    ) = rtc.build_target_protocol(
        target_labels,
        config.base.calibration_sizes,
        config.base.calibration_pool_fraction,
        window_size,
        config.base.stride,
    )
    evaluation_indices = np.flatnonzero(evaluation_mask)
    evaluation_labels = target_labels[evaluation_mask]
    source_evaluation_errors = source_target_errors[evaluation_mask]
    protocol = {
        "pool_size": pool_size,
        "guard_windows": guard_windows,
        "n_evaluation": int(len(evaluation_labels)),
        "n_evaluation_healthy": int(np.sum(evaluation_labels == 0)),
        "n_evaluation_fault": int(np.sum(evaluation_labels > 0)),
    }
    print(
        f"  Target protocol: support_pool={pool_size}, "
        f"guard={guard_windows}, evaluation={len(evaluation_labels)} "
        f"(healthy={protocol['n_evaluation_healthy']}, "
        f"fault={protocol['n_evaluation_fault']})"
    )

    source_state = {
        name: value.detach().cpu().clone()
        for name, value in source_model.state_dict().items()
    }
    rows = []
    for calibration_size in config.base.calibration_sizes:
        if calibration_size > len(calibration_candidates):
            print(
                f"  Samples={calibration_size}: insufficient target "
                f"support candidates ({len(calibration_candidates)})"
            )
            continue

        baseline_metrics_all = []
        adapted_target_metrics_all = []
        adapted_weighted_mixed_metrics_all = []
        for repeat_seed in range(config.base.n_repeats):
            rng = np.random.RandomState(repeat_seed)
            support_indices = rng.choice(
                calibration_candidates,
                size=calibration_size,
                replace=False,
            )

            baseline_support_errors = source_target_errors[
                support_indices
            ]
            baseline_threshold = threshold_details(
                baseline_support_errors
            )
            baseline_metrics = rtc.compute_metrics(
                evaluation_labels,
                source_evaluation_errors,
                baseline_threshold["threshold"],
            )
            baseline_metrics_all.append(baseline_metrics)
            rows.append(
                result_row(
                    experiment,
                    "source_model_target_3sigma",
                    calibration_size,
                    repeat_seed,
                    baseline_threshold,
                    baseline_metrics,
                    protocol,
                    config,
                )
            )

            # Restore the exact same pretrained source state before every
            # adaptation run.  Thus repeats differ only in target sampling
            # and adaptation randomness, not in source pretraining.
            source_model.load_state_dict(source_state)
            adaptation_seed = (
                config.base.model_seed
                + 100_000
                + calibration_size * 100
                + repeat_seed
            )
            adapted_model, target_loss, source_loss = adapt_model(
                source_model,
                source_train,
                target_test,
                support_indices,
                config,
                device,
                adaptation_seed,
            )
            adapted_support_errors, support_labels = errors_for_indices(
                adapted_model,
                target_test,
                support_indices,
                config,
                device,
            )
            if np.any(support_labels != 0):
                raise RuntimeError(
                    "Target adaptation samples must all be healthy"
                )
            adapted_threshold = threshold_details(
                adapted_support_errors
            )
            adapted_evaluation_errors, adapted_evaluation_labels = (
                errors_for_indices(
                    adapted_model,
                    target_test,
                    evaluation_indices,
                    config,
                    device,
                )
            )
            if not np.array_equal(
                adapted_evaluation_labels,
                evaluation_labels,
            ):
                raise RuntimeError("Evaluation labels changed unexpectedly")
            adapted_target_metrics = rtc.compute_metrics(
                evaluation_labels,
                adapted_evaluation_errors,
                adapted_threshold["threshold"],
            )
            adapted_target_metrics_all.append(adapted_target_metrics)
            rows.append(
                result_row(
                    experiment,
                    "fewshot_adapted_target_3sigma",
                    calibration_size,
                    repeat_seed,
                    adapted_threshold,
                    adapted_target_metrics,
                    protocol,
                    config,
                    {
                        "target_loss": target_loss,
                        "source_loss": source_loss,
                    },
                )
            )

            adapted_source_errors, adapted_source_labels = (
                rtc.reconstruction_errors(
                    adapted_model,
                    source_validation,
                    config.base,
                    device,
                )
            )
            if np.any(adapted_source_labels != 0):
                raise RuntimeError(
                    "Source threshold validation samples must all be healthy"
                )
            adapted_weighted_mixed_threshold = (
                weighted_mixed_threshold_details(
                    adapted_source_errors,
                    adapted_support_errors,
                )
            )
            adapted_weighted_mixed_metrics = rtc.compute_metrics(
                evaluation_labels,
                adapted_evaluation_errors,
                adapted_weighted_mixed_threshold["threshold"],
            )
            adapted_weighted_mixed_metrics_all.append(
                adapted_weighted_mixed_metrics
            )
            rows.append(
                result_row(
                    experiment,
                    "fewshot_adapted_weighted_mixed_3sigma",
                    calibration_size,
                    repeat_seed,
                    adapted_weighted_mixed_threshold,
                    adapted_weighted_mixed_metrics,
                    protocol,
                    config,
                    {
                        "target_loss": target_loss,
                        "source_loss": source_loss,
                    },
                    threshold_reference=(
                        "source_healthy_validation_plus_target_support"
                    ),
                    threshold_n_source=len(adapted_source_errors),
                    threshold_n_target=len(adapted_support_errors),
                )
            )
            del adapted_model

        baseline_fpr = np.mean(
            [item["fpr"] for item in baseline_metrics_all]
        )
        baseline_f1 = np.mean(
            [item["f1"] for item in baseline_metrics_all]
        )
        adapted_target_fpr = np.mean(
            [item["fpr"] for item in adapted_target_metrics_all]
        )
        adapted_target_f1 = np.mean(
            [item["f1"] for item in adapted_target_metrics_all]
        )
        adapted_weighted_mixed_fpr = np.mean(
            [
                item["fpr"]
                for item in adapted_weighted_mixed_metrics_all
            ]
        )
        adapted_weighted_mixed_f1 = np.mean(
            [
                item["f1"]
                for item in adapted_weighted_mixed_metrics_all
            ]
        )
        print(
            f"  Samples={calibration_size:>3d}: "
            f"adapted+target-th FPR={adapted_target_fpr:.4f}, "
            f"F1={adapted_target_f1:.4f}; "
            f"adapted+weighted-mixed-th "
            f"FPR={adapted_weighted_mixed_fpr:.4f}, "
            f"F1={adapted_weighted_mixed_f1:.4f}; "
            f"baseline target-3sigma FPR={baseline_fpr:.4f}, "
            f"F1={baseline_f1:.4f}"
        )
    return rows


def make_summary(results):
    metrics = [
        "threshold",
        "target_mean",
        "target_std",
        "accuracy",
        "precision",
        "recall",
        "f1",
        "auc",
        "fpr",
        "fnr",
    ]
    summary = (
        results.groupby(
            ["calib_size", "method"],
            as_index=False,
            sort=False,
        )[metrics]
        .agg(["mean", "std"])
        .reset_index()
    )
    summary.columns = [
        "_".join(str(part) for part in column if part).rstrip("_")
        if isinstance(column, tuple)
        else column
        for column in summary.columns
    ]
    method_rank = {
        method: index for index, method in enumerate(METHOD_ORDER)
    }
    summary["_method_rank"] = summary["method"].map(method_rank)
    summary = summary.sort_values(
        ["calib_size", "_method_rank"],
        ignore_index=True,
    )
    return summary.drop(columns="_method_rank")


def make_paired_comparison(results):
    metric_names = ["fpr", "fnr", "f1", "accuracy", "auc"]
    index = ["experiment", "calib_size", "seed"]
    wide = results.pivot(
        index=index,
        columns="method",
        values=metric_names,
    )
    rows = []
    for key, values in wide.iterrows():
        experiment, calibration_size, seed = key
        row = {
            "experiment": experiment,
            "calib_size": calibration_size,
            "seed": seed,
        }
        for metric in metric_names:
            baseline = values[
                (metric, "source_model_target_3sigma")
            ]
            adapted = values[
                (metric, "fewshot_adapted_target_3sigma")
            ]
            adapted_weighted_mixed = values[
                (
                    metric,
                    "fewshot_adapted_weighted_mixed_3sigma",
                )
            ]
            row[f"baseline_{metric}"] = baseline
            row[f"adapted_{metric}"] = adapted
            row[f"delta_{metric}"] = adapted - baseline
            row[f"adapted_weighted_mixed_{metric}"] = (
                adapted_weighted_mixed
            )
            row[f"delta_weighted_mixed_{metric}"] = (
                adapted_weighted_mixed - baseline
            )
        rows.append(row)
    return pd.DataFrame(rows)


def make_comparison_summary(paired):
    rows = []
    for calibration_size, group in paired.groupby("calib_size"):
        row = {
            "calib_size": calibration_size,
            "n_pairs": len(group),
        }
        for metric in ["fpr", "fnr", "f1", "accuracy", "auc"]:
            delta = group[f"delta_{metric}"]
            row[f"delta_{metric}_mean"] = delta.mean()
            row[f"delta_{metric}_std"] = delta.std()
            mixed_delta = group[f"delta_weighted_mixed_{metric}"]
            row[f"delta_weighted_mixed_{metric}_mean"] = (
                mixed_delta.mean()
            )
            row[f"delta_weighted_mixed_{metric}_std"] = (
                mixed_delta.std()
            )
        row["fpr_improvement_rate"] = float(
            np.mean(group["delta_fpr"] < 0)
        )
        row["f1_improvement_rate"] = float(
            np.mean(group["delta_f1"] > 0)
        )
        row["weighted_mixed_fpr_improvement_rate"] = float(
            np.mean(group["delta_weighted_mixed_fpr"] < 0)
        )
        row["weighted_mixed_f1_improvement_rate"] = float(
            np.mean(group["delta_weighted_mixed_f1"] > 0)
        )
        rows.append(row)
    return pd.DataFrame(rows).sort_values(
        "calib_size",
        ignore_index=True,
    )


def save_plot(results, output_path):
    styles = [
        (
            "source_model_target_3sigma",
            "Source model + target mean+3sigma",
            "#e67e22",
        ),
        (
            "fewshot_adapted_target_3sigma",
            "Few-shot adapted model + target mean+3sigma",
            "#2980b9",
        ),
        (
            "fewshot_adapted_weighted_mixed_3sigma",
            "Few-shot adapted model + weighted mixed mean+3sigma",
            "#27ae60",
        ),
    ]
    figure, axes = plt.subplots(1, 2, figsize=(13, 5))
    for metric, axis, title in [
        ("fpr", axes[0], "False Positive Rate"),
        ("f1", axes[1], "F1 Score"),
    ]:
        for method, label, color in styles:
            subset = results[results["method"] == method]
            grouped = subset.groupby("calib_size")[metric].agg(
                ["mean", "std"]
            )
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
        axis.set_xlabel("Target healthy support windows")
        axis.set_ylabel(metric.upper())
        axis.set_title(title)
        axis.set_ylim(-0.03, 1.03)
        axis.grid(alpha=0.3)
        axis.legend()
    figure.tight_layout()
    figure.savefig(output_path, dpi=160)
    plt.close(figure)


def save_run_config(config):
    serializable = {
        key: list(value) if isinstance(value, tuple) else value
        for key, value in config.base.__dict__.items()
    }
    serializable.update(
        {
            "adapt_epochs": config.adapt_epochs,
            "adapt_lr": config.adapt_lr,
            "source_replay_weight": config.source_replay_weight,
            "freeze_batchnorm": config.freeze_batchnorm,
            "threshold_formula": "calibration mean + 3 * calibration std",
            "sigma_k": SIGMA_K,
            "threshold_methods": {
                "source_model_target_3sigma": (
                    "source model + target support mean+3std"
                ),
                "fewshot_adapted_target_3sigma": (
                    "adapted model + target support mean+3std"
                ),
                "fewshot_adapted_weighted_mixed_3sigma": (
                    "adapted model + equal-domain-weight source-validation "
                    "and target-support error mean+3std"
                ),
            },
            "support_reuse_note": (
                "Target support is used for adaptation and contributes to "
                "the target-only and mixed-domain thresholds. All support "
                "windows are excluded from final evaluation."
            ),
            "source_domain_weight": SOURCE_DOMAIN_WEIGHT,
            "target_domain_weight": TARGET_DOMAIN_WEIGHT,
            "mixed_threshold_weighting": "Equal 50/50 domain weights.",
        }
    )
    path = os.path.join(config.base.output_dir, "run_config.json")
    with open(path, "w", encoding="utf-8") as file:
        json.dump(serializable, file, ensure_ascii=False, indent=2)


def main():
    config = load_config()
    os.makedirs(config.base.output_dir, exist_ok=True)
    save_run_config(config)
    device = torch.device(
        "cuda" if torch.cuda.is_available() else "cpu"
    )

    print(f"Device: {device}")
    print(f"Dataset dir: {config.base.dataset_dir}")
    print(f"Output dir: {config.base.output_dir}")
    print(f"Experiments: {', '.join(config.base.experiments)}")
    print(
        f"Target support sizes: {list(config.base.calibration_sizes)}, "
        f"repeats={config.base.n_repeats}, stride={config.base.stride}"
    )
    print(
        f"Adaptation: epochs={config.adapt_epochs}, "
        f"lr={config.adapt_lr:g}, "
        f"source_replay_weight={config.source_replay_weight:g}, "
        f"freeze_batchnorm={config.freeze_batchnorm}"
    )
    print(
        "Thresholds: target-support mean+3std and adapted-model "
        "50/50 weighted (source-validation + target-support) mean+3std"
    )

    all_rows = []
    for experiment in config.base.experiments:
        print(f"\n{'=' * 76}\nExperiment: {experiment}")
        all_rows.extend(
            evaluate_experiment(config, experiment, device)
        )

    results = pd.DataFrame(all_rows)
    results_path = os.path.join(
        config.base.output_dir,
        "fewshot_target_adaptation_results.csv",
    )
    results.to_csv(results_path, index=False)

    summary = make_summary(results)
    summary_path = os.path.join(
        config.base.output_dir,
        "fewshot_target_adaptation_summary.csv",
    )
    summary.to_csv(summary_path, index=False)

    paired = make_paired_comparison(results)
    paired_path = os.path.join(
        config.base.output_dir,
        "fewshot_target_adaptation_paired.csv",
    )
    paired.to_csv(paired_path, index=False)
    comparison = make_comparison_summary(paired)
    comparison_path = os.path.join(
        config.base.output_dir,
        "fewshot_target_adaptation_comparison.csv",
    )
    comparison.to_csv(comparison_path, index=False)

    plot_path = os.path.join(
        config.base.output_dir,
        "fewshot_target_adaptation.png",
    )
    save_plot(results, plot_path)
    metric_plot_paths = save_metric_pair_figures(
        results=results,
        output_dir=config.base.output_dir,
        filename_stem="fewshot_target_adaptation",
        styles=[
            (
                "source_model_target_3sigma",
                "Source model + target mean+3sigma",
                "#e67e22",
            ),
            (
                "fewshot_adapted_target_3sigma",
                "Few-shot adapted model + target mean+3sigma",
                "#2980b9",
            ),
            (
                "fewshot_adapted_weighted_mixed_3sigma",
                "Few-shot adapted model + weighted mixed mean+3sigma",
                "#27ae60",
            ),
        ],
        xlabel="Target healthy support windows",
    )

    print("\n" + "=" * 76)
    print("SUMMARY: few-shot target model adaptation")
    print("=" * 76)
    display_columns = [
        "calib_size",
        "method",
        "fpr_mean",
        "fpr_std",
        "fnr_mean",
        "f1_mean",
        "f1_std",
        "accuracy_mean",
        "auc_mean",
    ]
    print(
        summary[display_columns].to_string(
            index=False,
            float_format="%.4f",
        )
    )

    print("\nPaired change (adapted target-threshold - baseline):")
    comparison_columns = [
        "calib_size",
        "n_pairs",
        "delta_fpr_mean",
        "delta_f1_mean",
        "delta_accuracy_mean",
        "fpr_improvement_rate",
        "f1_improvement_rate",
    ]
    print(
        comparison[comparison_columns].to_string(
            index=False,
            float_format="%.4f",
        )
    )
    print(
        "\nPaired change "
        "(adapted weighted-mixed-threshold - baseline):"
    )
    weighted_mixed_comparison_columns = [
        "calib_size",
        "n_pairs",
        "delta_weighted_mixed_fpr_mean",
        "delta_weighted_mixed_f1_mean",
        "delta_weighted_mixed_accuracy_mean",
        "weighted_mixed_fpr_improvement_rate",
        "weighted_mixed_f1_improvement_rate",
    ]
    print(
        comparison[weighted_mixed_comparison_columns].to_string(
            index=False,
            float_format="%.4f",
        )
    )
    print(
        "\nInterpretation: delta_FPR < 0 and delta_F1 > 0 are better."
    )
    print(f"\nSaved: {results_path}")
    print(f"Saved: {summary_path}")
    print(f"Saved: {paired_path}")
    print(f"Saved: {comparison_path}")
    print(f"Saved: {plot_path}")
    print(f"Saved: {metric_plot_paths['fnr_auc']}")
    print(f"Saved: {metric_plot_paths['accuracy_precision']}")
    print("Done.")


if __name__ == "__main__":
    main()

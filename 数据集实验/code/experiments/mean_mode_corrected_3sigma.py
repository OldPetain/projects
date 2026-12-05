"""Mean-to-mode corrected upper-side three-sigma threshold.

This file is an independent experiment entry point based on
``upper_side_3sigma.py``.  It keeps the same CNN reconstruction-error pipeline
and target calibration protocol, but adds a split-normal inspired threshold:

    1. Estimate the mean of target healthy calibration errors.
    2. Estimate lower-side and upper-side standard deviations around the mean.
    3. Shift the mean to the probability peak / mode using the split-normal
       mean-mode relationship.
    4. Set the threshold as corrected_mode + 3 * upper_sigma.

For a split/two-piece normal distribution:

    mean = mode + sqrt(2/pi) * (sigma_upper - sigma_lower)

Therefore:

    corrected_mode = mean - sqrt(2/pi) * (sigma_upper - sigma_lower)
    threshold      = corrected_mode + 3 * sigma_upper

The script compares:
    1. source_3sigma
    2. target_3sigma
    3. target_upper_side_3sigma
    4. target_mean_mode_corrected_3sigma

Environment variables:
    DATASET_DIR, OUTPUT_DIR, EXPERIMENTS, CALIBRATION_SIZES, N_REPEATS,
    CALIBRATION_POOL_FRACTION, STRIDE, MODEL_SEED, MAX_EPOCHS, PATIENCE,
    BATCH_SIZE, FORCE_RECOMPUTE

Default output:
    results/reproduction/mean_mode_corrected_3sigma/

Quick run:
    EXPERIMENTS=g1to2 FORCE_RECOMPUTE=1 \
      python -u code/experiments/mean_mode_corrected_3sigma.py
"""

import json
import math
import os
from dataclasses import replace

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import torch

import robust_transfer_conformal as rtc
from metric_plot_utils import save_metric_pair_figures


SIGMA_K = 3.0
METHOD_ORDER = [
    "source_3sigma",
    "target_3sigma",
    "target_upper_side_3sigma",
    "target_mean_mode_corrected_3sigma",
]

MEAN_TO_MODE_COEF = math.sqrt(2.0 / math.pi)


def load_config():
    config = rtc.load_config()
    if "OUTPUT_DIR" not in os.environ:
        config = replace(
            config,
            output_dir=os.path.join(
                rtc.PROJECT_ROOT,
                "results",
                "reproduction",
                "mean_mode_corrected_3sigma",
            ),
        )
    return config


def _side_sigma(values, center, side):
    """Root-mean-square one-sided deviation around ``center``."""
    values = np.asarray(values, dtype=np.float64)
    if side == "lower":
        deviations = center - values[values < center]
    elif side == "upper":
        deviations = values[values > center] - center
    else:
        raise ValueError("side must be 'lower' or 'upper'")

    if len(deviations) == 0:
        return np.nan, 0
    return float(np.sqrt(np.mean(np.square(deviations)))), int(len(deviations))


def target_upper_side_3sigma_threshold(calibration_errors):
    """Baseline from upper_side_3sigma.py: mean + 3 * upper-side sigma."""
    calibration_errors = np.asarray(calibration_errors, dtype=np.float64)
    mean = float(calibration_errors.mean())
    ordinary_std = rtc.positive_scale(
        float(calibration_errors.std()),
        calibration_errors,
    )
    upper_sigma, upper_count = _side_sigma(
        calibration_errors,
        mean,
        "upper",
    )
    if not np.isfinite(upper_sigma):
        upper_sigma = ordinary_std

    return {
        "threshold": float(mean + SIGMA_K * upper_sigma),
        "target_mean": mean,
        "target_std": ordinary_std,
        "upper_sigma": float(upper_sigma),
        "upper_count": upper_count,
        "upper_fraction": float(upper_count / len(calibration_errors)),
    }


def mean_mode_corrected_3sigma_threshold(calibration_errors):
    """Mean-to-mode corrected upper-side 3-sigma threshold.

    The lower and upper scales are both measured around the calibration mean.
    The corrected mode is then obtained from the split-normal mean-mode
    relationship:

        mode = mean - sqrt(2/pi) * (sigma_upper - sigma_lower)

    Finally:

        threshold = mode + 3 * sigma_upper
    """
    calibration_errors = np.asarray(calibration_errors, dtype=np.float64)
    if calibration_errors.ndim != 1 or len(calibration_errors) < 2:
        raise ValueError(
            "At least two one-dimensional calibration errors are required"
        )

    mean = float(calibration_errors.mean())
    ordinary_std = rtc.positive_scale(
        float(calibration_errors.std()),
        calibration_errors,
    )

    lower_sigma, lower_count = _side_sigma(
        calibration_errors,
        mean,
        "lower",
    )
    upper_sigma, upper_count = _side_sigma(
        calibration_errors,
        mean,
        "upper",
    )

    if not np.isfinite(lower_sigma):
        lower_sigma = ordinary_std
    if not np.isfinite(upper_sigma):
        upper_sigma = ordinary_std

    lower_sigma = rtc.positive_scale(lower_sigma, calibration_errors)
    upper_sigma = rtc.positive_scale(upper_sigma, calibration_errors)

    mode_shift = MEAN_TO_MODE_COEF * (upper_sigma - lower_sigma)
    corrected_mode = mean - mode_shift
    threshold = corrected_mode + SIGMA_K * upper_sigma

    return {
        "threshold": float(threshold),
        "target_mean": mean,
        "target_std": ordinary_std,
        "lower_sigma": float(lower_sigma),
        "upper_sigma": float(upper_sigma),
        "lower_count": lower_count,
        "upper_count": upper_count,
        "lower_fraction": float(lower_count / len(calibration_errors)),
        "upper_fraction": float(upper_count / len(calibration_errors)),
        "mode_shift": float(mode_shift),
        "corrected_mode": float(corrected_mode),
        "asymmetry_gap": float(upper_sigma - lower_sigma),
        "asymmetry_ratio": float(upper_sigma / lower_sigma),
    }


def make_result_row(
    experiment,
    method,
    calibration_size,
    seed,
    threshold_details,
    metrics,
    protocol,
):
    row = {
        "experiment": experiment,
        "method": method,
        "calib_size": calibration_size,
        "seed": seed,
        "threshold": float(threshold_details["threshold"]),
        "target_mean": threshold_details.get("target_mean", np.nan),
        "target_std": threshold_details.get("target_std", np.nan),
        "lower_sigma": threshold_details.get("lower_sigma", np.nan),
        "upper_sigma": threshold_details.get("upper_sigma", np.nan),
        "lower_count": threshold_details.get("lower_count", np.nan),
        "upper_count": threshold_details.get("upper_count", np.nan),
        "lower_fraction": threshold_details.get("lower_fraction", np.nan),
        "upper_fraction": threshold_details.get("upper_fraction", np.nan),
        "mode_shift": threshold_details.get("mode_shift", np.nan),
        "corrected_mode": threshold_details.get("corrected_mode", np.nan),
        "asymmetry_gap": threshold_details.get("asymmetry_gap", np.nan),
        "asymmetry_ratio": threshold_details.get("asymmetry_ratio", np.nan),
        "calibration_pool_size": protocol["pool_size"],
        "guard_windows": protocol["guard_windows"],
        "n_evaluation": protocol["n_evaluation"],
    }
    row.update(metrics)
    return row


def evaluate_experiment(config, experiment, device):
    source_errors, target_errors, target_labels, window_size = (
        rtc.get_source_and_target_errors(config, experiment, device)
    )
    (
        calibration_candidates,
        evaluation_mask,
        pool_size,
        guard_windows,
    ) = rtc.build_target_protocol(
        target_labels,
        config.calibration_sizes,
        config.calibration_pool_fraction,
        window_size,
        config.stride,
    )
    evaluation_errors = target_errors[evaluation_mask]
    evaluation_labels = target_labels[evaluation_mask]
    protocol = {
        "pool_size": pool_size,
        "guard_windows": guard_windows,
        "n_evaluation": len(evaluation_labels),
    }

    print(
        f"  Target protocol: calibration_pool={pool_size}, "
        f"guard={guard_windows}, evaluation={len(evaluation_labels)} "
        f"(healthy={(evaluation_labels == 0).sum()}, "
        f"fault={(evaluation_labels > 0).sum()})"
    )

    source_threshold = rtc.source_three_sigma_threshold(source_errors)
    rows = []
    for calibration_size in config.calibration_sizes:
        if calibration_size > len(calibration_candidates):
            print(
                f"  Calib={calibration_size}: insufficient calibration "
                f"candidates ({len(calibration_candidates)})"
            )
            continue

        per_method = {method: [] for method in METHOD_ORDER}
        shifts = []
        upper_counts = []
        for seed in range(config.n_repeats):
            rng = np.random.RandomState(seed)
            calibration_indices = rng.choice(
                calibration_candidates,
                size=calibration_size,
                replace=False,
            )
            calibration_errors = target_errors[calibration_indices]

            target_3sigma_details = {
                "threshold": rtc.target_three_sigma_threshold(
                    calibration_errors
                ),
                "target_mean": float(calibration_errors.mean()),
                "target_std": float(calibration_errors.std()),
            }
            upper_side_details = target_upper_side_3sigma_threshold(
                calibration_errors
            )
            corrected_details = mean_mode_corrected_3sigma_threshold(
                calibration_errors
            )
            shifts.append(corrected_details["mode_shift"])
            upper_counts.append(corrected_details["upper_count"])

            methods = {
                "source_3sigma": {"threshold": source_threshold},
                "target_3sigma": target_3sigma_details,
                "target_upper_side_3sigma": upper_side_details,
                "target_mean_mode_corrected_3sigma": corrected_details,
            }

            for method, details in methods.items():
                metrics = rtc.compute_metrics(
                    evaluation_labels,
                    evaluation_errors,
                    details["threshold"],
                )
                per_method[method].append(metrics)
                rows.append(
                    make_result_row(
                        experiment=experiment,
                        method=method,
                        calibration_size=calibration_size,
                        seed=seed,
                        threshold_details=details,
                        metrics=metrics,
                        protocol=protocol,
                    )
                )

        def _avg(method, metric):
            return float(np.mean([item[metric] for item in per_method[method]]))

        print(
            f"  Calib={calibration_size:>3d}: "
            f"corrected FPR={_avg('target_mean_mode_corrected_3sigma', 'fpr'):.4f}, "
            f"F1={_avg('target_mean_mode_corrected_3sigma', 'f1'):.4f}; "
            f"upper-side FPR={_avg('target_upper_side_3sigma', 'fpr'):.4f}, "
            f"target-3sigma FPR={_avg('target_3sigma', 'fpr'):.4f}; "
            f"mode_shift(avg)={np.mean(shifts):.6f}, "
            f"upper_count(avg)={np.mean(upper_counts):.1f}"
        )
    return rows


def make_summary(results):
    metrics = [
        "threshold",
        "accuracy",
        "precision",
        "recall",
        "f1",
        "auc",
        "fpr",
        "fnr",
        "target_mean",
        "target_std",
        "lower_sigma",
        "upper_sigma",
        "mode_shift",
        "corrected_mode",
        "asymmetry_gap",
        "asymmetry_ratio",
        "upper_count",
        "upper_fraction",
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


def save_plot(results, output_path):
    methods = [
        ("source_3sigma", "Source mean + 3 sigma", "#7f8c8d"),
        ("target_3sigma", "Target mean + 3 sigma", "#e67e22"),
        (
            "target_upper_side_3sigma",
            "Target upper-side 3 sigma",
            "#16a085",
        ),
        (
            "target_mean_mode_corrected_3sigma",
            "Mean-mode corrected upper 3 sigma",
            "#8e44ad",
        ),
    ]
    figure, axes = plt.subplots(1, 2, figsize=(13, 5))
    for metric, axis, title in [
        ("fpr", axes[0], "False Positive Rate"),
        ("f1", axes[1], "F1 Score"),
    ]:
        for method, label, color in methods:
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
    serializable = {
        key: list(value) if isinstance(value, tuple) else value
        for key, value in config.__dict__.items()
    }
    serializable["threshold_formula"] = (
        "corrected_mode = mean - sqrt(2/pi) * (upper_sigma - lower_sigma); "
        "threshold = corrected_mode + 3 * upper_sigma"
    )
    serializable["sigma_k"] = SIGMA_K
    path = os.path.join(config.output_dir, "run_config.json")
    with open(path, "w", encoding="utf-8") as file:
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
        f"repeats={config.n_repeats}, stride={config.stride}"
    )
    print(
        "Threshold: mean-to-mode corrected upper-side 3-sigma "
        "based on split-normal mean-mode relation"
    )

    all_rows = []
    for experiment in config.experiments:
        print(f"\n{'=' * 76}\nExperiment: {experiment}")
        all_rows.extend(
            evaluate_experiment(config, experiment, device)
        )

    results = pd.DataFrame(all_rows)
    results_path = os.path.join(
        config.output_dir,
        "mean_mode_corrected_3sigma_results.csv",
    )
    results.to_csv(results_path, index=False)

    summary = make_summary(results)
    summary_path = os.path.join(
        config.output_dir,
        "mean_mode_corrected_3sigma_summary.csv",
    )
    summary.to_csv(summary_path, index=False)

    plot_path = os.path.join(
        config.output_dir,
        "mean_mode_corrected_3sigma.png",
    )
    save_plot(results, plot_path)
    metric_plot_paths = save_metric_pair_figures(
        results=results,
        output_dir=config.output_dir,
        filename_stem="mean_mode_corrected_3sigma",
        styles=[
            ("source_3sigma", "Source mean + 3 sigma", "#7f8c8d"),
            ("target_3sigma", "Target mean + 3 sigma", "#e67e22"),
            (
                "target_upper_side_3sigma",
                "Target upper-side 3 sigma",
                "#16a085",
            ),
            (
                "target_mean_mode_corrected_3sigma",
                "Mean-mode corrected upper 3 sigma",
                "#8e44ad",
            ),
        ],
        xlabel="Target healthy calibration samples",
    )

    print("\n" + "=" * 76)
    print("SUMMARY: mean-to-mode corrected upper-side 3-sigma threshold")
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
    ]
    print(
        summary[display_columns].to_string(
            index=False,
            float_format="%.4f",
        )
    )
    print(f"\nSaved: {results_path}")
    print(f"Saved: {summary_path}")
    print(f"Saved: {plot_path}")
    print(f"Saved: {metric_plot_paths['fnr_auc']}")
    print(f"Saved: {metric_plot_paths['accuracy_precision']}")
    print("Done.")


if __name__ == "__main__":
    main()

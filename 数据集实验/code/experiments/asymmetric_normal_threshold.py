"""Cross-condition threshold calibration with an asymmetric normal model.

This script is a separate experiment entry point.  It keeps the same CNN
reconstruction-error pipeline used by the adaptive-threshold experiments, but
calibrates the decision threshold with a split/asymmetric normal assumption:

    healthy reconstruction errors are centred around a mode, while the left
    side and right side may have different standard deviations.

For target healthy calibration errors E_t:

    mode_t         = half-sample-mode(E_t)
    sigma_left_t   = RMS(mode_t - e) for e < mode_t
    sigma_right_t  = RMS(e - mode_t) for e > mode_t

The asymmetric-normal upper threshold is:

    threshold = mode_t + z_asym * sigma_right_t

where z_asym is chosen so the theoretical upper-tail probability is ALPHA:

    P(X > threshold) = ALPHA

For a split normal, when threshold is on the right side of the mode:

    z_asym = Phi^{-1}(1 - ALPHA * (sigma_left + sigma_right)
                         / (2 * sigma_right))

If sigma_left == sigma_right, this reduces to the usual normal quantile.  For
ALPHA=0.00135, it is close to the familiar 3-sigma rule.

The script compares:
    1. source_3sigma
    2. target_3sigma
    3. target_upper_side_3sigma
    4. target_asymmetric_normal
    5. transfer_asymmetric_normal
    6. transfer_asymmetric_conformal

The two transfer methods use source-condition healthy validation errors to
estimate the source left/right shape.  The target few-shot left/right scales
are then shrunk towards source shape scaled to the target calibration standard
deviation:

    lambda_n = n / (n + SHRINKAGE_C)
    sigma_left_mix  = lambda_n * sigma_left_t
                      + (1-lambda_n) * sigma_left_source_shape * std_t
    sigma_right_mix = lambda_n * sigma_right_t
                      + (1-lambda_n) * sigma_right_source_shape * std_t

``transfer_asymmetric_normal`` uses the split-normal theoretical quantile.
``transfer_asymmetric_conformal`` uses a finite-sample source conformal
quantile after right-side standardisation:

    q_source = conformal_quantile((E_s - mode_s) / sigma_right_s, 1 - ALPHA)
    threshold = mode_t + q_source * sigma_right_mix

Environment variables:
    DATASET_DIR, OUTPUT_DIR, EXPERIMENTS, CALIBRATION_SIZES, N_REPEATS,
    ALPHA, SHRINKAGE_C, CALIBRATION_POOL_FRACTION, STRIDE, MODEL_SEED,
    MAX_EPOCHS, PATIENCE, BATCH_SIZE, FORCE_RECOMPUTE

Default output:
    results/reproduction/asymmetric_normal_threshold/

Quick run:
    EXPERIMENTS=g1to2 FORCE_RECOMPUTE=1 \
      python -u code/experiments/asymmetric_normal_threshold.py
"""

import json
import math
import os
from dataclasses import replace
from statistics import NormalDist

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
    "target_asymmetric_normal",
    "transfer_asymmetric_normal",
    "transfer_asymmetric_conformal",
]

NORMAL = NormalDist()


def load_config():
    config = rtc.load_config()
    if "OUTPUT_DIR" not in os.environ:
        config = replace(
            config,
            output_dir=os.path.join(
                rtc.PROJECT_ROOT,
                "results",
                "reproduction",
                "asymmetric_normal_threshold",
            ),
        )
    return config


def half_sample_mode(values):
    """Estimate the densest point of a one-dimensional sample.

    This is a small robust mode estimator.  It repeatedly keeps the shortest
    interval containing roughly half of the current samples.  Compared with the
    mean, it is less pulled by the longer tail, which is exactly what we need
    for a split/asymmetric normal threshold.
    """
    values = np.sort(np.asarray(values, dtype=np.float64))
    if values.ndim != 1 or len(values) == 0:
        raise ValueError("Mode input must be a non-empty one-dimensional array")

    current = values
    while len(current) > 2:
        n = len(current)
        half = int(math.ceil(n / 2.0))
        widths = current[half - 1 :] - current[: n - half + 1]
        start = int(np.argmin(widths))
        current = current[start : start + half]
    return float(current.mean())


def _rms_positive(deviations):
    deviations = np.asarray(deviations, dtype=np.float64)
    if len(deviations) == 0:
        return np.nan
    return float(np.sqrt(np.mean(np.square(deviations))))


def split_normal_statistics(values):
    """Estimate mode, left scale and right scale for asymmetric-normal errors."""
    values = np.asarray(values, dtype=np.float64)
    if values.ndim != 1 or len(values) < 2:
        raise ValueError(
            "At least two one-dimensional errors are required"
        )

    mode = half_sample_mode(values)
    left_deviation = mode - values[values < mode]
    right_deviation = values[values > mode] - mode

    ordinary_std = rtc.positive_scale(float(values.std()), values)
    left_sigma = _rms_positive(left_deviation)
    right_sigma = _rms_positive(right_deviation)
    if not np.isfinite(left_sigma):
        left_sigma = ordinary_std
    if not np.isfinite(right_sigma):
        right_sigma = ordinary_std

    left_sigma = rtc.positive_scale(left_sigma, values)
    right_sigma = rtc.positive_scale(right_sigma, values)
    ordinary_std = rtc.positive_scale(ordinary_std, values)

    return {
        "mode": mode,
        "mean": float(values.mean()),
        "std": ordinary_std,
        "left_sigma": float(left_sigma),
        "right_sigma": float(right_sigma),
        "left_count": int(len(left_deviation)),
        "right_count": int(len(right_deviation)),
        "asymmetry_ratio": float(right_sigma / left_sigma),
    }


def split_normal_right_quantile(alpha, left_sigma, right_sigma):
    """Return z such that split-normal right-tail probability is alpha."""
    left_sigma = float(left_sigma)
    right_sigma = float(right_sigma)
    if not 0.0 < alpha < 1.0:
        raise ValueError("alpha must be between 0 and 1")
    if left_sigma <= 0.0 or right_sigma <= 0.0:
        raise ValueError("left_sigma and right_sigma must be positive")

    survival = alpha * (left_sigma + right_sigma) / (2.0 * right_sigma)
    eps = np.finfo(np.float64).eps
    survival = min(max(float(survival), eps), 1.0 - eps)
    return float(NORMAL.inv_cdf(1.0 - survival))


def upper_side_3sigma_threshold(calibration_errors):
    """Baseline: mean + 3 * upper-side semi-deviation."""
    calibration_errors = np.asarray(calibration_errors, dtype=np.float64)
    mean = float(calibration_errors.mean())
    upper_errors = calibration_errors[calibration_errors > mean]
    if len(upper_errors) == 0:
        upper_sigma = 0.0
    else:
        upper_sigma = float(
            np.sqrt(np.mean(np.square(upper_errors - mean)))
        )
    return {
        "threshold": float(mean + SIGMA_K * upper_sigma),
        "target_mean": mean,
        "target_std": float(calibration_errors.std()),
        "upper_sigma": upper_sigma,
        "upper_count": int(len(upper_errors)),
        "upper_fraction": float(len(upper_errors) / len(calibration_errors)),
    }


def target_asymmetric_normal_threshold(target_stats, alpha):
    z_asym = split_normal_right_quantile(
        alpha,
        target_stats["left_sigma"],
        target_stats["right_sigma"],
    )
    threshold = target_stats["mode"] + z_asym * target_stats["right_sigma"]
    return {
        "threshold": float(threshold),
        "target_mode": target_stats["mode"],
        "target_mean": target_stats["mean"],
        "target_std": target_stats["std"],
        "target_left_sigma": target_stats["left_sigma"],
        "target_right_sigma": target_stats["right_sigma"],
        "target_left_count": target_stats["left_count"],
        "target_right_count": target_stats["right_count"],
        "target_asymmetry_ratio": target_stats["asymmetry_ratio"],
        "z_asym": z_asym,
    }


def source_asymmetric_tail(source_errors, alpha):
    source_stats = split_normal_statistics(source_errors)
    source_scores = (
        np.asarray(source_errors, dtype=np.float64) - source_stats["mode"]
    ) / source_stats["right_sigma"]
    conformal_quantile, conformal_rank = rtc.conformal_upper_quantile(
        source_scores,
        alpha,
    )
    z_asym = split_normal_right_quantile(
        alpha,
        source_stats["left_sigma"],
        source_stats["right_sigma"],
    )
    return {
        "source_mode": source_stats["mode"],
        "source_mean": source_stats["mean"],
        "source_std": source_stats["std"],
        "source_left_sigma": source_stats["left_sigma"],
        "source_right_sigma": source_stats["right_sigma"],
        "source_left_count": source_stats["left_count"],
        "source_right_count": source_stats["right_count"],
        "source_asymmetry_ratio": source_stats["asymmetry_ratio"],
        "source_z_asym": z_asym,
        "source_conformal_quantile": conformal_quantile,
        "source_conformal_rank": conformal_rank,
        "n_source": len(source_errors),
        "source_left_shape": source_stats["left_sigma"] / source_stats["std"],
        "source_right_shape": source_stats["right_sigma"] / source_stats["std"],
    }


def transfer_asymmetric_threshold(
    source_tail,
    target_stats,
    calibration_size,
    shrinkage_c,
    alpha,
    conformal=False,
):
    shrinkage_weight = calibration_size / (calibration_size + shrinkage_c)
    source_scaled_left = (
        source_tail["source_left_shape"] * target_stats["std"]
    )
    source_scaled_right = (
        source_tail["source_right_shape"] * target_stats["std"]
    )
    mixed_left_sigma = (
        shrinkage_weight * target_stats["left_sigma"]
        + (1.0 - shrinkage_weight) * source_scaled_left
    )
    mixed_right_sigma = (
        shrinkage_weight * target_stats["right_sigma"]
        + (1.0 - shrinkage_weight) * source_scaled_right
    )
    mixed_left_sigma = rtc.positive_scale(
        mixed_left_sigma,
        [target_stats["mode"], target_stats["mean"], target_stats["std"]],
    )
    mixed_right_sigma = rtc.positive_scale(
        mixed_right_sigma,
        [target_stats["mode"], target_stats["mean"], target_stats["std"]],
    )

    if conformal:
        z_value = source_tail["source_conformal_quantile"]
    else:
        z_value = split_normal_right_quantile(
            alpha,
            mixed_left_sigma,
            mixed_right_sigma,
        )

    threshold = target_stats["mode"] + z_value * mixed_right_sigma
    return {
        "threshold": float(threshold),
        "target_mode": target_stats["mode"],
        "target_mean": target_stats["mean"],
        "target_std": target_stats["std"],
        "target_left_sigma": target_stats["left_sigma"],
        "target_right_sigma": target_stats["right_sigma"],
        "target_left_count": target_stats["left_count"],
        "target_right_count": target_stats["right_count"],
        "target_asymmetry_ratio": target_stats["asymmetry_ratio"],
        "source_scaled_left_sigma": float(source_scaled_left),
        "source_scaled_right_sigma": float(source_scaled_right),
        "mixed_left_sigma": float(mixed_left_sigma),
        "mixed_right_sigma": float(mixed_right_sigma),
        "shrinkage_weight": float(shrinkage_weight),
        "z_asym": float(z_value),
    }


def make_result_row(
    experiment,
    method,
    calibration_size,
    seed,
    threshold_details,
    source_tail,
    metrics,
    protocol,
    config,
):
    row = {
        "experiment": experiment,
        "method": method,
        "calib_size": calibration_size,
        "seed": seed,
        "alpha": config.alpha,
        "shrinkage_c": config.shrinkage_c,
        "threshold": threshold_details["threshold"],
        "calibration_pool_size": protocol["pool_size"],
        "guard_windows": protocol["guard_windows"],
        "n_evaluation": protocol["n_evaluation"],
    }
    row.update(source_tail)
    row.update(
        {
            key: value
            for key, value in threshold_details.items()
            if key != "threshold"
        }
    )
    row.update(metrics)
    return row


def evaluate_experiment(config, experiment, device):
    source_errors, target_errors, target_labels, window_size = (
        rtc.get_source_and_target_errors(config, experiment, device)
    )
    source_tail = source_asymmetric_tail(source_errors, config.alpha)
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
        f"  Source asym: mode={source_tail['source_mode']:.6f}, "
        f"left_sigma={source_tail['source_left_sigma']:.6f}, "
        f"right_sigma={source_tail['source_right_sigma']:.6f}, "
        f"ratio={source_tail['source_asymmetry_ratio']:.3f}, "
        f"q_conf={source_tail['source_conformal_quantile']:.3f}"
    )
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
        right_counts = []
        for seed in range(config.n_repeats):
            rng = np.random.RandomState(seed)
            calibration_indices = rng.choice(
                calibration_candidates,
                size=calibration_size,
                replace=False,
            )
            calibration_errors = target_errors[calibration_indices]
            target_stats = split_normal_statistics(calibration_errors)
            right_counts.append(target_stats["right_count"])

            source_details = {"threshold": source_threshold}
            target_3sigma_details = {
                "threshold": rtc.target_three_sigma_threshold(
                    calibration_errors
                ),
                "target_mean": float(calibration_errors.mean()),
                "target_std": float(calibration_errors.std()),
            }
            upper_details = upper_side_3sigma_threshold(calibration_errors)
            target_asym_details = target_asymmetric_normal_threshold(
                target_stats,
                config.alpha,
            )
            transfer_asym_details = transfer_asymmetric_threshold(
                source_tail,
                target_stats,
                calibration_size,
                config.shrinkage_c,
                config.alpha,
                conformal=False,
            )
            transfer_conformal_details = transfer_asymmetric_threshold(
                source_tail,
                target_stats,
                calibration_size,
                config.shrinkage_c,
                config.alpha,
                conformal=True,
            )

            methods = {
                "source_3sigma": source_details,
                "target_3sigma": target_3sigma_details,
                "target_upper_side_3sigma": upper_details,
                "target_asymmetric_normal": target_asym_details,
                "transfer_asymmetric_normal": transfer_asym_details,
                "transfer_asymmetric_conformal": transfer_conformal_details,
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
                        source_tail=source_tail,
                        metrics=metrics,
                        protocol=protocol,
                        config=config,
                    )
                )

        def _avg(method, metric):
            return float(np.mean([item[metric] for item in per_method[method]]))

        print(
            f"  Calib={calibration_size:>3d}: "
            f"asym FPR={_avg('target_asymmetric_normal', 'fpr'):.4f}, "
            f"F1={_avg('target_asymmetric_normal', 'f1'):.4f}; "
            f"transfer FPR={_avg('transfer_asymmetric_normal', 'fpr'):.4f}, "
            f"F1={_avg('transfer_asymmetric_normal', 'f1'):.4f}; "
            f"target-3sigma FPR={_avg('target_3sigma', 'fpr'):.4f}, "
            f"right_count(avg)={np.mean(right_counts):.1f}"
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
        "z_asym",
        "target_left_sigma",
        "target_right_sigma",
        "target_asymmetry_ratio",
        "shrinkage_weight",
    ]
    available_metrics = [metric for metric in metrics if metric in results.columns]
    summary = (
        results.groupby(
            ["calib_size", "method"],
            as_index=False,
            sort=False,
        )[available_metrics]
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
            "target_asymmetric_normal",
            "Target asymmetric normal",
            "#8e44ad",
        ),
        (
            "transfer_asymmetric_normal",
            "Transfer asymmetric normal",
            "#2980b9",
        ),
        (
            "transfer_asymmetric_conformal",
            "Transfer asymmetric conformal",
            "#c0392b",
        ),
    ]
    figure, axes = plt.subplots(1, 2, figsize=(14, 5))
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
        axis.legend(fontsize=8)
    figure.tight_layout()
    figure.savefig(output_path, dpi=160)
    plt.close(figure)


def save_config(config):
    serializable = {
        key: list(value) if isinstance(value, tuple) else value
        for key, value in config.__dict__.items()
    }
    serializable["threshold_formula"] = (
        "split/asymmetric normal: mode + z_asym * sigma_right"
    )
    serializable["sigma_k_for_3sigma_baselines"] = SIGMA_K
    serializable["mode_estimator"] = "half_sample_mode"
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
        f"repeats={config.n_repeats}, alpha={config.alpha}, "
        f"shrinkage_c={config.shrinkage_c}, stride={config.stride}"
    )
    print(
        "Threshold: asymmetric normal mode + z_asym * right_sigma; "
        "with source-shape transfer and conformal variants"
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
        "asymmetric_normal_threshold_results.csv",
    )
    results.to_csv(results_path, index=False)

    summary = make_summary(results)
    summary_path = os.path.join(
        config.output_dir,
        "asymmetric_normal_threshold_summary.csv",
    )
    summary.to_csv(summary_path, index=False)

    plot_path = os.path.join(
        config.output_dir,
        "asymmetric_normal_threshold.png",
    )
    save_plot(results, plot_path)
    metric_plot_paths = save_metric_pair_figures(
        results=results,
        output_dir=config.output_dir,
        filename_stem="asymmetric_normal_threshold",
        styles=[
            ("source_3sigma", "Source mean + 3 sigma", "#7f8c8d"),
            ("target_3sigma", "Target mean + 3 sigma", "#e67e22"),
            (
                "target_upper_side_3sigma",
                "Target upper-side 3 sigma",
                "#16a085",
            ),
            (
                "target_asymmetric_normal",
                "Target asymmetric normal",
                "#8e44ad",
            ),
            (
                "transfer_asymmetric_normal",
                "Transfer asymmetric normal",
                "#2980b9",
            ),
            (
                "transfer_asymmetric_conformal",
                "Transfer asymmetric conformal",
                "#c0392b",
            ),
        ],
        xlabel="Target healthy calibration samples",
        legend_fontsize=7,
    )

    print("\n" + "=" * 76)
    print("SUMMARY: asymmetric-normal cross-condition threshold calibration")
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

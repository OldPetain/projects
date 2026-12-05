"""Leakage-controlled target mean+3*sigma threshold calibration.

This is an independent corrected version of ``adaptive_threshold.py``.
The original file is not modified.

The experiment keeps the original idea:

1. Train a CNN autoencoder on source-condition healthy data only.
2. Compute a source baseline threshold from source healthy validation errors.
3. Randomly sample a few target-condition healthy windows.
4. Recalibrate the threshold as target mean + 3 * target standard deviation.
5. Evaluate source and target thresholds on the same held-out target region.

The correction is the target-data protocol:

    target healthy calibration pool
        -> overlap guard interval
        -> held-out target evaluation region

The entire calibration pool and guard interval are excluded from evaluation.
Thus sampled target calibration windows are never counted in FPR, FNR, F1,
accuracy or AUC.  The guard length is ceil(window_size / stride) - 1, which
prevents sliding-window overlap across the calibration/evaluation boundary.

This is a fixed-k target mean+3*sigma method, not conformal calibration.

Environment variables:
    DATASET_DIR, OUTPUT_DIR, EXPERIMENTS, CALIBRATION_SIZES, N_REPEATS,
    CALIBRATION_POOL_FRACTION, STRIDE, MODEL_SEED, MAX_EPOCHS, PATIENCE,
    BATCH_SIZE, FORCE_RECOMPUTE

Default experiments:
    e1,e2,e3,e4,e5 and all 12 cross-condition tasks.

Quick run:
    EXPERIMENTS=g1to2 CALIBRATION_SIZES=5,10,20,50,100 N_REPEATS=5 \
    FORCE_RECOMPUTE=1 \
      python -u code/experiments/adaptive_threshold_strict.py
"""

import json
import os
from dataclasses import dataclass, replace

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import torch

import robust_transfer_conformal as rtc
from metric_plot_utils import save_metric_pair_figures


SIGMA_K = 3.0
SAME_CONDITION_EXPERIMENTS = ["e1", "e2", "e3", "e4", "e5"]
ALL_EXPERIMENTS = SAME_CONDITION_EXPERIMENTS + rtc.CROSS_EXPERIMENTS


@dataclass(frozen=True)
class StrictConfig:
    base: rtc.Config
    k: float


def load_config():
    base = rtc.load_config()
    if "EXPERIMENTS" not in os.environ:
        base = replace(base, experiments=tuple(ALL_EXPERIMENTS))
    if "OUTPUT_DIR" not in os.environ:
        base = replace(
            base,
            output_dir=os.path.join(
                rtc.PROJECT_ROOT,
                "results",
                "reproduction",
                "adaptive_threshold_strict",
            ),
        )
    return StrictConfig(base=base, k=SIGMA_K)


def mean_k_sigma_details(errors, k):
    errors = np.asarray(errors, dtype=np.float64)
    if errors.ndim != 1 or len(errors) < 2:
        raise ValueError("At least two one-dimensional errors are required")
    mean = float(errors.mean())
    std = float(errors.std())
    return {
        "threshold": mean + k * std,
        "mean": mean,
        "std": std,
    }


def result_row(
    experiment,
    method,
    calibration_size,
    seed,
    threshold_details,
    metrics,
    protocol,
    k,
):
    row = {
        "experiment": experiment,
        "scope": (
            "cross_condition"
            if experiment in rtc.CROSS_EXPERIMENTS
            else "same_condition"
        ),
        "method": method,
        "calib_size": calibration_size,
        "seed": seed,
        "k": k,
        "threshold": threshold_details["threshold"],
        "calibration_error_mean": threshold_details["mean"],
        "calibration_error_std": threshold_details["std"],
        "calibration_pool_size": protocol["pool_size"],
        "guard_windows": protocol["guard_windows"],
        "n_evaluation": protocol["n_evaluation"],
        "n_evaluation_healthy": protocol["n_evaluation_healthy"],
        "n_evaluation_fault": protocol["n_evaluation_fault"],
    }
    row.update(metrics)
    return row


def evaluate_experiment(config, experiment, device):
    source_errors, target_errors, target_labels, window_size = (
        rtc.get_source_and_target_errors(
            config.base,
            experiment,
            device,
        )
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
    evaluation_errors = target_errors[evaluation_mask]
    evaluation_labels = target_labels[evaluation_mask]
    protocol = {
        "pool_size": int(pool_size),
        "guard_windows": int(guard_windows),
        "n_evaluation": int(len(evaluation_labels)),
        "n_evaluation_healthy": int(np.sum(evaluation_labels == 0)),
        "n_evaluation_fault": int(np.sum(evaluation_labels > 0)),
    }

    print(
        f"  Target protocol: calibration_pool={pool_size}, "
        f"guard={guard_windows}, evaluation={len(evaluation_labels)} "
        f"(healthy={protocol['n_evaluation_healthy']}, "
        f"fault={protocol['n_evaluation_fault']})"
    )

    rows = []
    source_threshold = mean_k_sigma_details(source_errors, config.k)
    source_metrics = rtc.compute_metrics(
        evaluation_labels,
        evaluation_errors,
        source_threshold["threshold"],
    )
    rows.append(
        result_row(
            experiment=experiment,
            method="source_mean_k_sigma",
            calibration_size=0,
            seed=0,
            threshold_details=source_threshold,
            metrics=source_metrics,
            protocol=protocol,
            k=config.k,
        )
    )
    print(
        f"  Source baseline: FPR={source_metrics['fpr']:.4f}, "
        f"F1={source_metrics['f1']:.4f}"
    )

    for calibration_size in config.base.calibration_sizes:
        if calibration_size > len(calibration_candidates):
            print(
                f"  Calib={calibration_size}: insufficient calibration "
                f"candidates ({len(calibration_candidates)})"
            )
            continue

        seed_metrics = []
        for seed in range(config.base.n_repeats):
            rng = np.random.RandomState(seed)
            calibration_indices = rng.choice(
                calibration_candidates,
                size=calibration_size,
                replace=False,
            )
            calibration_errors = target_errors[calibration_indices]
            target_threshold = mean_k_sigma_details(
                calibration_errors,
                config.k,
            )
            metrics = rtc.compute_metrics(
                evaluation_labels,
                evaluation_errors,
                target_threshold["threshold"],
            )
            seed_metrics.append(metrics)
            rows.append(
                result_row(
                    experiment=experiment,
                    method="target_mean_k_sigma",
                    calibration_size=calibration_size,
                    seed=seed,
                    threshold_details=target_threshold,
                    metrics=metrics,
                    protocol=protocol,
                    k=config.k,
                )
            )

        print(
            f"  Calib={calibration_size:>3d}: "
            f"FPR={np.mean([m['fpr'] for m in seed_metrics]):.4f}, "
            f"F1={np.mean([m['f1'] for m in seed_metrics]):.4f} "
            f"(avg over {config.base.n_repeats} seeds)"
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
    ]
    summary = (
        results.groupby(
            ["scope", "calib_size", "method"],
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
    scope_rank = {"cross_condition": 0, "same_condition": 1}
    method_rank = {
        "source_mean_k_sigma": 0,
        "target_mean_k_sigma": 1,
    }
    summary["_scope_rank"] = summary["scope"].map(scope_rank)
    summary["_method_rank"] = summary["method"].map(method_rank)
    summary = summary.sort_values(
        ["_scope_rank", "calib_size", "_method_rank"],
        ignore_index=True,
    )
    return summary.drop(columns=["_scope_rank", "_method_rank"])


def plot_scope(results):
    cross_results = results[results["scope"] == "cross_condition"]
    if not cross_results.empty:
        return cross_results, "Cross-condition"
    return results, "Selected experiments"


def save_plot(results, output_path):
    plotted, scope_title = plot_scope(results)
    source = plotted[plotted["method"] == "source_mean_k_sigma"]
    target = plotted[plotted["method"] == "target_mean_k_sigma"]

    figure, axes = plt.subplots(1, 2, figsize=(13, 5))
    for metric, axis, title in [
        ("fpr", axes[0], "False Positive Rate"),
        ("f1", axes[1], "F1 Score"),
    ]:
        if not source.empty:
            source_mean = float(source[metric].mean())
            axis.axhline(
                source_mean,
                color="#7f8c8d",
                linestyle="--",
                linewidth=2,
                label=f"Source threshold ({source_mean:.3f})",
            )
        grouped = target.groupby("calib_size")[metric].agg(
            ["mean", "std"]
        )
        if not grouped.empty:
            axis.errorbar(
                grouped.index,
                grouped["mean"],
                yerr=grouped["std"].fillna(0.0),
                marker="o",
                capsize=4,
                linewidth=2,
                color="#2980b9",
                label="Target mean + 3 sigma",
            )
        axis.set_xlabel("Target healthy calibration windows")
        axis.set_ylabel(metric.upper())
        axis.set_title(f"{scope_title}: {title}")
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
            "k": config.k,
            "threshold_formula": "mean(errors) + 3 * std(errors)",
            "evaluation_protocol": (
                "The full target calibration pool and an overlap guard "
                "interval are excluded from final evaluation."
            ),
            "is_conformal": False,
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
        f"Calibration sizes: {list(config.base.calibration_sizes)}, "
        f"repeats={config.base.n_repeats}, "
        f"k={config.k:g}, stride={config.base.stride}"
    )
    print(
        "Protocol: disjoint calibration pool -> overlap guard -> evaluation"
    )

    all_rows = []
    for experiment in config.base.experiments:
        print(f"\n{'=' * 68}\nExperiment: {experiment}")
        all_rows.extend(
            evaluate_experiment(config, experiment, device)
        )

    results = pd.DataFrame(all_rows)
    results_path = os.path.join(
        config.base.output_dir,
        "adaptive_threshold_strict_results.csv",
    )
    results.to_csv(results_path, index=False)

    summary = make_summary(results)
    summary_path = os.path.join(
        config.base.output_dir,
        "adaptive_threshold_strict_summary.csv",
    )
    summary.to_csv(summary_path, index=False)

    plot_path = os.path.join(
        config.base.output_dir,
        "adaptive_threshold_strict.png",
    )
    save_plot(results, plot_path)
    plotted, scope_title = plot_scope(results)
    metric_plot_paths = save_metric_pair_figures(
        results=plotted,
        output_dir=config.base.output_dir,
        filename_stem="adaptive_threshold_strict",
        styles=[
            (
                "source_mean_k_sigma",
                "Source mean + 3 sigma",
                "#7f8c8d",
            ),
            (
                "target_mean_k_sigma",
                "Target mean + 3 sigma",
                "#2980b9",
            ),
        ],
        xlabel="Target healthy calibration windows",
        horizontal_methods={"source_mean_k_sigma"},
        title_prefix=scope_title,
    )

    cross_summary = summary[
        summary["scope"] == "cross_condition"
    ]
    displayed = cross_summary if not cross_summary.empty else summary
    print("\n" + "=" * 68)
    print("SUMMARY: leakage-controlled adaptive threshold")
    print("=" * 68)
    display_columns = [
        "scope",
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
        displayed[display_columns].to_string(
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

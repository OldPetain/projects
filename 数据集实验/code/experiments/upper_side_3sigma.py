"""Target threshold using mean plus three upper-side semi-deviations.

The proposed threshold uses only target healthy calibration errors above their
overall mean when estimating the upper-side scale:

    mu = mean(E_target_calibration)
    upper = {e in E_target_calibration | e > mu}
    sigma_upper = sqrt(mean((upper - mu) ** 2))
    threshold = mu + 3 * sigma_upper

``sigma_upper`` is centred on the overall mean, not on the mean of the upper
subset.  This makes it an upper-side semi-deviation that is consistent with
the ``mean + 3*sigma`` threshold form.

The script compares:
    1. source_3sigma
    2. target_3sigma
    3. target_upper_side_3sigma

It is an independent experiment entry point and does not modify the existing
adaptive, robust-transfer or UCB scripts.

Environment variables:
    DATASET_DIR, OUTPUT_DIR, EXPERIMENTS, CALIBRATION_SIZES, N_REPEATS,
    CALIBRATION_POOL_FRACTION, STRIDE, MODEL_SEED, MAX_EPOCHS, PATIENCE,
    BATCH_SIZE, FORCE_RECOMPUTE

Default output:
    results/reproduction/upper_side_3sigma/

Quick run with freshly trained CNN:
    EXPERIMENTS=g1to2 FORCE_RECOMPUTE=1 \
      python -u code/experiments/upper_side_3sigma.py
"""

import json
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
]


def load_config():
    config = rtc.load_config()
    if "OUTPUT_DIR" not in os.environ:
        config = replace(
            config,
            output_dir=os.path.join(
                rtc.PROJECT_ROOT,
                "results",
                "reproduction",
                "upper_side_3sigma",
            ),
        )
    return config


def upper_side_3sigma_threshold(calibration_errors):
    """Return mean + 3 * upper-side semi-deviation and its diagnostics."""
    calibration_errors = np.asarray(calibration_errors, dtype=np.float64)
    if calibration_errors.ndim != 1 or len(calibration_errors) < 2:
        raise ValueError(
            "At least two one-dimensional calibration errors are required"
        )

    mean = float(calibration_errors.mean())
    upper_errors = calibration_errors[calibration_errors > mean]
    if len(upper_errors) == 0:
        upper_sigma = 0.0
    else:
        upper_sigma = float(
            np.sqrt(np.mean(np.square(upper_errors - mean)))
        )
    threshold = mean + SIGMA_K * upper_sigma
    return {
        "threshold": float(threshold),
        "target_mean": mean,
        "target_std": float(calibration_errors.std()),
        "upper_sigma": upper_sigma,
        "upper_count": int(len(upper_errors)),
        "upper_fraction": float(len(upper_errors) / len(calibration_errors)),
    }


def make_result_row(
    experiment,
    method,
    calibration_size,
    seed,
    threshold,
    diagnostics,
    metrics,
    protocol,
):
    row = {
        "experiment": experiment,
        "method": method,
        "calib_size": calibration_size,
        "seed": seed,
        "threshold": float(threshold),
        "target_mean": diagnostics.get("target_mean", np.nan),
        "target_std": diagnostics.get("target_std", np.nan),
        "upper_sigma": diagnostics.get("upper_sigma", np.nan),
        "upper_count": diagnostics.get("upper_count", np.nan),
        "upper_fraction": diagnostics.get("upper_fraction", np.nan),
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
        upper_counts = []
        for seed in range(config.n_repeats):
            rng = np.random.RandomState(seed)
            calibration_indices = rng.choice(
                calibration_candidates,
                size=calibration_size,
                replace=False,
            )
            calibration_errors = target_errors[calibration_indices]

            target_diagnostics = {
                "target_mean": float(calibration_errors.mean()),
                "target_std": float(calibration_errors.std()),
            }
            target_threshold = rtc.target_three_sigma_threshold(
                calibration_errors
            )
            upper_details = upper_side_3sigma_threshold(
                calibration_errors
            )
            upper_counts.append(upper_details["upper_count"])

            methods = {
                "source_3sigma": (
                    source_threshold,
                    {},
                ),
                "target_3sigma": (
                    target_threshold,
                    target_diagnostics,
                ),
                "target_upper_side_3sigma": (
                    upper_details["threshold"],
                    upper_details,
                ),
            }
            for method, (threshold, diagnostics) in methods.items():
                metrics = rtc.compute_metrics(
                    evaluation_labels,
                    evaluation_errors,
                    threshold,
                )
                per_method[method].append(metrics)
                rows.append(
                    make_result_row(
                        experiment=experiment,
                        method=method,
                        calibration_size=calibration_size,
                        seed=seed,
                        threshold=threshold,
                        diagnostics=diagnostics,
                        metrics=metrics,
                        protocol=protocol,
                    )
                )

        target_fpr = np.mean(
            [item["fpr"] for item in per_method["target_3sigma"]]
        )
        target_f1 = np.mean(
            [item["f1"] for item in per_method["target_3sigma"]]
        )
        upper_fpr = np.mean(
            [
                item["fpr"]
                for item in per_method["target_upper_side_3sigma"]
            ]
        )
        upper_f1 = np.mean(
            [
                item["f1"]
                for item in per_method["target_upper_side_3sigma"]
            ]
        )
        print(
            f"  Calib={calibration_size:>3d}: "
            f"upper-side FPR={upper_fpr:.4f}, F1={upper_f1:.4f}; "
            f"target-3sigma FPR={target_fpr:.4f}, F1={target_f1:.4f}; "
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
        "upper_sigma",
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
            "Target mean + 3 upper sigma",
            "#16a085",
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
        "mean + 3 * sqrt(mean((x[x > mean] - mean)^2))"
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
        "Threshold: mean + 3 * "
        "sqrt(mean((upper_errors - mean)^2))"
    )

    all_rows = []
    for experiment in config.experiments:
        print(f"\n{'=' * 68}\nExperiment: {experiment}")
        all_rows.extend(
            evaluate_experiment(config, experiment, device)
        )

    results = pd.DataFrame(all_rows)
    results_path = os.path.join(
        config.output_dir,
        "upper_side_3sigma_results.csv",
    )
    results.to_csv(results_path, index=False)

    summary = make_summary(results)
    summary_path = os.path.join(
        config.output_dir,
        "upper_side_3sigma_summary.csv",
    )
    summary.to_csv(summary_path, index=False)

    plot_path = os.path.join(
        config.output_dir,
        "upper_side_3sigma.png",
    )
    save_plot(results, plot_path)
    metric_plot_paths = save_metric_pair_figures(
        results=results,
        output_dir=config.output_dir,
        filename_stem="upper_side_3sigma",
        styles=[
            ("source_3sigma", "Source mean + 3 sigma", "#7f8c8d"),
            ("target_3sigma", "Target mean + 3 sigma", "#e67e22"),
            (
                "target_upper_side_3sigma",
                "Target mean + 3 upper sigma",
                "#16a085",
            ),
        ],
        xlabel="Target healthy calibration samples",
    )

    print("\n" + "=" * 68)
    print("SUMMARY: upper-side 3-sigma threshold")
    print("=" * 68)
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

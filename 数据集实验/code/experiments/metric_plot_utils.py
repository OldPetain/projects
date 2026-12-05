"""Shared metric-pair plotting helpers for threshold experiments."""

import os

import matplotlib.pyplot as plt


METRIC_FIGURES = {
    "fnr_auc": (
        ("fnr", "False Negative Rate"),
        ("auc", "Area Under ROC Curve"),
    ),
    "accuracy_precision": (
        ("accuracy", "Accuracy"),
        ("precision", "Precision"),
    ),
}


def save_metric_pair_figures(
    results,
    output_dir,
    filename_stem,
    styles,
    xlabel,
    horizontal_methods=(),
    title_prefix="",
    legend_fontsize=8,
):
    """Save FNR/AUC and accuracy/precision as two two-panel figures."""
    paths = {}
    horizontal_methods = set(horizontal_methods)

    for suffix, metric_specs in METRIC_FIGURES.items():
        figure, axes = plt.subplots(1, 2, figsize=(13, 5))
        for (metric, title), axis in zip(metric_specs, axes):
            for method, label, color in styles:
                subset = results[results["method"] == method]
                if subset.empty:
                    continue

                if method in horizontal_methods:
                    value = float(subset[metric].mean())
                    axis.axhline(
                        value,
                        color=color,
                        linestyle="--",
                        linewidth=2,
                        label=f"{label} ({value:.3f})",
                    )
                    continue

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

            axis.set_xlabel(xlabel)
            axis.set_ylabel(metric.upper())
            axis.set_title(
                f"{title_prefix}: {title}" if title_prefix else title
            )
            axis.set_ylim(-0.03, 1.03)
            axis.grid(alpha=0.3)
            axis.legend(fontsize=legend_fontsize)

        figure.tight_layout()
        path = os.path.join(
            output_dir,
            f"{filename_stem}_{suffix}.png",
        )
        figure.savefig(path, dpi=160)
        plt.close(figure)
        paths[suffix] = path

    return paths

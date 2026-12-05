"""
Figure 5: Adaptive Threshold Calibration Curve
Shows FPR and F1 vs number of calibration samples, with error bands.
"""
import pandas as pd
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

# ── Config ───────────────────────────────────────
CSV_PATH = "d:/vscode_project/Dataset/methods/results_adaptive/adaptive_threshold_results.csv"
OUT_DIR  = "d:/vscode_project/Dataset/methods/results_prediction/figures"

plt.rcParams.update({
    "font.family": "serif", "font.size": 12,
    "axes.labelsize": 14, "axes.titlesize": 15,
    "legend.fontsize": 11, "figure.dpi": 150, "savefig.dpi": 300,
    "savefig.bbox": "tight",
})

# ── Load & Aggregate ─────────────────────────────
df = pd.read_csv(CSV_PATH)
same_exps = ["e1", "e2", "e3", "e4", "e5"]
cross_exps = [e for e in df["experiment"].unique() if e.startswith("g")]

def aggregate(exps, label):
    sub = df[df["experiment"].isin(exps)]
    # For calib_size=0, there's only seed=0 (no random sampling)
    grp = sub.groupby("calib_size").agg(
        fpr_mean=("fpr", "mean"), fpr_std=("fpr", "std"),
        f1_mean=("f1", "mean"),  f1_std=("f1", "std"),
    ).reset_index()
    # Fill NaN std (calib_size=0 has only 1 row)
    grp["fpr_std"] = grp["fpr_std"].fillna(0)
    grp["f1_std"] = grp["f1_std"].fillna(0)
    return grp

same = aggregate(same_exps, "Same-Condition")
cross = aggregate(cross_exps, "Cross-Condition")

# ── Plot ─────────────────────────────────────────
fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(15, 6))
sizes = [0, 5, 10, 20, 50, 100]
cw = 0.85  # small x-offset to separate same/cross markers

# Color-blind friendly palette
SAME_COLOR = "#0072B2"   # blue
CROSS_COLOR = "#D55E00"  # orange-red

# ── Panel (a): FPR ──
for label, data, color, offset in [
    ("Same-Condition",  same,  SAME_COLOR,  -cw),
    ("Cross-Condition", cross, CROSS_COLOR, +cw),
]:
    x = np.array(data["calib_size"])
    y_mean = data["fpr_mean"].values
    y_std  = data["fpr_std"].values
    # Use log scale for better visibility of small values
    ax1.errorbar(x + offset, y_mean, yerr=y_std,
                 fmt="o-", color=color, capsize=4, capthick=1.5, lw=2,
                 markersize=8, label=label, markeredgecolor="white",
                 markeredgewidth=0.8)
    # Annotate key values
    for xi, yi in zip(x, y_mean):
        if xi == 0 or xi == 20:
            ax1.annotate(f"{yi:.3f}", (xi + offset, yi),
                         textcoords="offset points", xytext=(0, 12),
                         fontsize=9, ha="center", color=color, fontweight="bold")

ax1.set_yscale("log")
ax1.set_xticks(sizes)
ax1.set_xticklabels(["0\n(baseline)", "5", "10", "20", "50", "100"])
ax1.set_ylabel("False Positive Rate (log scale)")
ax1.set_xlabel("Number of Calibration Samples (N)")
ax1.set_title("(a) FPR vs Calibration Samples", fontweight="bold")
ax1.legend(loc="upper right", framealpha=0.9)
ax1.grid(True, alpha=0.3, which="both")
# Add reduction annotations
ax1.annotate("198× reduction\nat N=20", xy=(20, 0.0045),
             xytext=(40, 0.0008),
             arrowprops=dict(arrowstyle="->", color="green", lw=1.8),
             fontsize=10, color="green", fontweight="bold")

# ── Panel (b): F1 Score ──
for label, data, color, offset in [
    ("Same-Condition",  same,  SAME_COLOR,  -cw),
    ("Cross-Condition", cross, CROSS_COLOR, +cw),
]:
    x = np.array(data["calib_size"])
    y_mean = data["f1_mean"].values
    y_std  = data["f1_std"].values
    ax2.errorbar(x + offset, y_mean, yerr=y_std,
                 fmt="o-", color=color, capsize=4, capthick=1.5, lw=2,
                 markersize=8, label=label, markeredgecolor="white",
                 markeredgewidth=0.8)

ax2.set_xticks(sizes)
ax2.set_xticklabels(["0\n(baseline)", "5", "10", "20", "50", "100"])
ax2.set_ylabel("F1 Score")
ax2.set_xlabel("Number of Calibration Samples (N)")
ax2.set_title("(b) F1 Score vs Calibration Samples", fontweight="bold")
ax2.set_ylim(0.78, 1.01)
ax2.legend(loc="lower right", framealpha=0.9)
ax2.grid(True, alpha=0.3)

# Highlight "acceptable" region
ax2.axhspan(0.95, 1.01, alpha=0.06, color="green")
ax2.text(60, 0.955, "Excellent", fontsize=9, color="green", ha="center")

# ── Suptitle ──
fig.suptitle("Figure 5. Adaptive Threshold Calibration Performance\n"
             "(CNN Autoencoder, mean ± std across 5 seeds × 5 same-condition "
             "+ 12 cross-condition experiments)",
             fontsize=14, fontweight="bold", y=1.02)
plt.tight_layout()

savepath = f"{OUT_DIR}/fig_calibration_curve.png"
fig.savefig(savepath, dpi=300)
print(f"Saved → {savepath}")
plt.close()

# ── Print aggregated values for verification ──
print("\nSame-Condition aggregates:")
print(same.to_string(index=False))
print("\nCross-Condition aggregates:")
print(cross.to_string(index=False))

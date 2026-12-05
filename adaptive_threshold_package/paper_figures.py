"""
Publication-quality figures for Scientific Data Paper 1.
Generates:
  - fig_pca_conditions.png  : PCA of all 4 conditions coloured by fault severity
  - fig_tsne_conditions.png : t-SNE of all 4 conditions coloured by fault severity
  - fig_error_distribution.png : Reconstruction error histograms (healthy vs fault)
  - fig_fpr_heatmap.png     : Cross-condition FPR heatmap (4×4)
"""

import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.ticker import PercentFormatter
from sklearn.decomposition import PCA
from sklearn.manifold import TSNE
import os

# ── Config ───────────────────────────────────────────────────────
DATASET_DIR = "d:/vscode_project/Dataset/methods/dataset/processed"
OUTPUT_DIR  = "d:/vscode_project/Dataset/methods/results_prediction/figures"
os.makedirs(OUTPUT_DIR, exist_ok=True)

plt.rcParams.update({
    "font.family": "serif",
    "font.size": 11,
    "axes.labelsize": 13,
    "axes.titlesize": 14,
    "legend.fontsize": 9,
    "figure.dpi": 150,
    "savefig.dpi": 300,
    "savefig.bbox": "tight",
})

CONDITION_NAMES = {"G1": "G1 (900rpm, 37kW)", "G2": "G2 (1134rpm, 74kW)",
                   "G3": "G3 (1429rpm, 148kW)", "G4": "G4 (1539rpm, 185kW)"}
FAULT_LABELS = ["Healthy (0mm)", "Minor (0.2mm)", "Severe (2.0mm)"]
FAULT_COLORS = ["#2ecc71", "#f39c12", "#e74c3c"]        # green, orange, red
FAULT_MARKERS = ["o", "s", "^"]
CONDITION_COLORS = {"G1": "#3498db", "G2": "#2ecc71", "G3": "#e67e22", "G4": "#9b59b6"}

# ── Helpers ──────────────────────────────────────────────────────

def load_condition_data(condition):
    """Load and subsample test data for a single condition experiment."""
    path = os.path.join(DATASET_DIR, f"{condition}.npz")
    data = np.load(path, allow_pickle=True)
    X_test = data["X_test"]
    y_test = data["y_test"]
    return X_test, y_test


def load_all_conditions(max_per_class=2000):
    """Load test data from all 4 same-condition experiments (e1–e4)."""
    X_all, y_all, cond_all = [], [], []
    for i, exp in enumerate(["e1", "e2", "e3", "e4"]):
        X, y = load_condition_data(exp)
        # subsample for t-SNE feasibility
        for c in [0, 1, 2]:
            idx = np.where(y == c)[0]
            if len(idx) > max_per_class:
                idx = np.random.RandomState(42).choice(idx, max_per_class, replace=False)
            X_all.append(X[idx])
            y_all.append(y[idx])
            cond_all.append(np.full(len(idx), f"G{i+1}"))
    return np.concatenate(X_all), np.concatenate(y_all), np.concatenate(cond_all)


def downsample_for_tsne(X, cond, y, n_total=3000):
    """Further downsample for t-SNE (computationally expensive)."""
    n_per = n_total // 12  # 3 faults × 4 conditions
    X_out, c_out, y_out = [], [], []
    for ci in ["G1", "G2", "G3", "G4"]:
        for yi in [0, 1, 2]:
            idx = np.where((cond == ci) & (y == yi))[0]
            if len(idx) > n_per:
                idx = np.random.RandomState(42).choice(idx, n_per, replace=False)
            X_out.append(X[idx])
            c_out.append(cond[idx])
            y_out.append(y[idx])
    return np.concatenate(X_out), np.concatenate(c_out), np.concatenate(y_out)


# ╔══════════════════════════════════════════════════════════════════╗
# ║  FIGURE 2: PCA Distribution (All 4 Conditions)                  ║
# ╚══════════════════════════════════════════════════════════════════╝

def make_pca_figure():
    print("[1/3] Loading data for PCA...")
    X, y, cond = load_all_conditions(max_per_class=3000)

    print("[1/3] Running PCA...")
    pca = PCA(n_components=2, random_state=42)
    X_pca = pca.fit_transform(X)

    fig, axes = plt.subplots(2, 2, figsize=(14, 12))

    # ── Top-left: PCA coloured by fault type (all conditions pooled) ──
    ax = axes[0, 0]
    for yi, (label, color, marker) in enumerate(zip(FAULT_LABELS, FAULT_COLORS, FAULT_MARKERS)):
        mask = y == yi
        ax.scatter(X_pca[mask, 0], X_pca[mask, 1], c=color, label=label,
                   marker=marker, alpha=0.35, s=8, edgecolors="none")
    ax.set_title("(a) PCA Coloured by Fault Severity")
    ax.set_xlabel(f"PC1 ({pca.explained_variance_ratio_[0]:.1%})")
    ax.set_ylabel(f"PC2 ({pca.explained_variance_ratio_[1]:.1%})")
    ax.legend(loc="upper right", markerscale=2.5)

    # ── Top-right: PCA coloured by condition ──
    ax = axes[0, 1]
    for ci, (cname, ccolor) in enumerate(CONDITION_COLORS.items()):
        mask = cond == f"G{ci+1}"
        ax.scatter(X_pca[mask, 0], X_pca[mask, 1], c=ccolor,
                   label=CONDITION_NAMES[f"G{ci+1}"], alpha=0.35, s=8, edgecolors="none")
    ax.set_title("(b) PCA Coloured by Operating Condition")
    ax.set_xlabel(f"PC1 ({pca.explained_variance_ratio_[0]:.1%})")
    ax.set_ylabel(f"PC2 ({pca.explained_variance_ratio_[1]:.1%})")
    ax.legend(loc="upper right", markerscale=2.5)

    # ── Bottom-left: PCA per-condition panels (G1 vs G4) ──
    ax = axes[1, 0]
    for yi, (label, color, marker) in enumerate(zip(FAULT_LABELS, FAULT_COLORS, FAULT_MARKERS)):
        g1_mask = (cond == "G1") & (y == yi)
        g4_mask = (cond == "G4") & (y == yi)
        ax.scatter(X_pca[g1_mask, 0], X_pca[g1_mask, 1],
                   c=color, marker="o", alpha=0.5, s=10, edgecolors="none",
                   label=f"{label} (G1)" if yi == 0 else f"{label}" if yi == 2 else f"{label}")
        ax.scatter(X_pca[g4_mask, 0], X_pca[g4_mask, 1],
                   c=color, marker="s", alpha=0.5, s=10, edgecolors="none",
                   label=f"{label} (G4)")
    ax.set_title("(c) G1 (○) vs G4 (□) — Extreme Condition Shift")
    ax.set_xlabel(f"PC1 ({pca.explained_variance_ratio_[0]:.1%})")
    ax.set_ylabel(f"PC2 ({pca.explained_variance_ratio_[1]:.1%})")
    ax.legend(loc="upper right", markerscale=2, fontsize=7)

    # ── Bottom-right: explained variance ──
    ax = axes[1, 1]
    pca_full = PCA(random_state=42).fit(X)
    cumsum = np.cumsum(pca_full.explained_variance_ratio_)
    n_components = np.arange(1, len(cumsum) + 1)
    ax.bar(range(1, 21), pca_full.explained_variance_ratio_[:20] * 100,
           color="#3498db", alpha=0.7, label="Individual")
    ax.plot(range(1, 21), cumsum[:20] * 100, "ro-", ms=4, label="Cumulative")
    ax.axhline(y=90, color="gray", ls="--", lw=0.8, label="90% threshold")
    ax.set_title("(d) PCA Explained Variance Ratio (Top 20 PCs)")
    ax.set_xlabel("Principal Component")
    ax.set_ylabel("Explained Variance (%)")
    ax.legend(fontsize=8)
    ax.set_xticks(range(1, 21, 2))

    fig.suptitle("Figure 2. PCA Visualization of 48-Channel Vibration Data Across Operating Conditions",
                 fontsize=15, fontweight="bold", y=1.01)
    plt.tight_layout()
    savepath = os.path.join(OUTPUT_DIR, "fig_pca_conditions.png")
    fig.savefig(savepath, bbox_inches="tight", dpi=300)
    print(f"[1/3] Saved → {savepath}")
    plt.close()


# ╔══════════════════════════════════════════════════════════════════╗
# ║  FIGURE 3: t-SNE Distribution                                   ║
# ╚══════════════════════════════════════════════════════════════════╝

def make_tsne_figure():
    print("[2/3] Loading data for t-SNE...")
    X, y, cond = load_all_conditions(max_per_class=1500)
    X_sub, c_sub, y_sub = downsample_for_tsne(X, cond, y, n_total=3600)

    print("[2/3] Running t-SNE (this may take 1-2 minutes)...")
    tsne = TSNE(n_components=2, perplexity=30, random_state=42, max_iter=1000, verbose=0)
    X_tsne = tsne.fit_transform(X_sub)

    fig, axes = plt.subplots(1, 2, figsize=(16, 7))

    # ── Left: t-SNE coloured by fault type ──
    ax = axes[0]
    for yi, (label, color, marker) in enumerate(zip(FAULT_LABELS, FAULT_COLORS, FAULT_MARKERS)):
        mask = y_sub == yi
        ax.scatter(X_tsne[mask, 0], X_tsne[mask, 1], c=color, label=label,
                   marker=marker, alpha=0.5, s=15, edgecolors="none")
    ax.set_title("(a) t-SNE Coloured by Fault Severity")
    ax.set_xlabel("t-SNE Component 1")
    ax.set_ylabel("t-SNE Component 2")
    ax.legend(markerscale=2.5, loc="lower right")

    # ── Right: t-SNE coloured by operating condition ──
    ax = axes[1]
    for ci, (cname, ccolor) in enumerate(CONDITION_COLORS.items()):
        mask = c_sub == f"G{ci+1}"
        ax.scatter(X_tsne[mask, 0], X_tsne[mask, 1], c=ccolor,
                   label=CONDITION_NAMES[f"G{ci+1}"], alpha=0.5, s=15, edgecolors="none")
    ax.set_title("(b) t-SNE Coloured by Operating Condition")
    ax.set_xlabel("t-SNE Component 1")
    ax.set_ylabel("t-SNE Component 2")
    ax.legend(markerscale=2.5, loc="lower right")

    fig.suptitle("Figure 3. t-SNE Visualization of Cross-Condition Data Distribution",
                 fontsize=15, fontweight="bold", y=1.02)
    plt.tight_layout()
    savepath = os.path.join(OUTPUT_DIR, "fig_tsne_conditions.png")
    fig.savefig(savepath, bbox_inches="tight", dpi=300)
    print(f"[2/3] Saved → {savepath}")
    plt.close()


# ╔══════════════════════════════════════════════════════════════════╗
# ║  FIGURE 4: Cross-Condition FPR Heatmap                          ║
# ╚══════════════════════════════════════════════════════════════════╝

def make_fpr_heatmap():
    """Generate cross-condition FPR heatmap from experimental data."""
    print("[3/3] Building FPR heatmap...")

    # FPR values from paper Table 7 (CNN Autoencoder, cross-condition)
    # Rows = source (train), Columns = target (test)
    conditions = ["G1", "G2", "G3", "G4"]
    fpr_matrix = np.array([
        [0.0,   1.000, 1.000, 1.000],   # G1 → *
        [1.000, 0.0,   1.000, 1.000],   # G2 → *
        [1.000, 0.438, 0.0,   1.000],   # G3 → *
        [1.000, 1.000, 0.293, 0.0  ],   # G4 → *
    ])

    fig, ax = plt.subplots(figsize=(7, 6))
    im = ax.imshow(fpr_matrix, cmap="RdYlGn_r", vmin=0, vmax=1, aspect="equal")

    # Annotate each cell
    for i in range(4):
        for j in range(4):
            if i == j:
                ax.text(j, i, "—", ha="center", va="center", fontsize=18, fontweight="bold",
                        color="gray")
            else:
                val = fpr_matrix[i, j]
                color = "white" if val > 0.7 else "black"
                ax.text(j, i, f"{val:.3f}", ha="center", va="center",
                        fontsize=16, fontweight="bold", color=color)
                if val <= 0.5:
                    ax.add_patch(plt.Rectangle((j-0.48, i-0.48), 0.96, 0.96,
                                  fill=False, edgecolor="blue", lw=2.5))

    ax.set_xticks(range(4))
    ax.set_yticks(range(4))
    ax.set_xticklabels(conditions, fontsize=14)
    ax.set_yticklabels(conditions, fontsize=14)
    ax.set_xlabel("Target (Test) Condition", fontsize=14)
    ax.set_ylabel("Source (Train) Condition", fontsize=14)
    ax.set_title("Cross-Condition False Positive Rate\n(CNN Autoencoder, 3σ Threshold)",
                 fontsize=13, fontweight="bold")
    plt.colorbar(im, ax=ax, label="False Positive Rate", shrink=0.8)

    # Add annotations
    ax.annotate("Partially\ntransferable",
                xy=(1, 2), xytext=(3, 0.5),
                arrowprops=dict(arrowstyle="->", color="blue", lw=1.5),
                fontsize=9, color="blue", fontweight="bold")
    ax.annotate("Partially\ntransferable",
                xy=(2, 3), xytext=(3.5, 2.5),
                arrowprops=dict(arrowstyle="->", color="blue", lw=1.5),
                fontsize=9, color="blue", fontweight="bold")

    plt.tight_layout()
    savepath = os.path.join(OUTPUT_DIR, "fig_fpr_heatmap.png")
    fig.savefig(savepath, bbox_inches="tight", dpi=300)
    print(f"[3/3] Saved → {savepath}")
    plt.close()


# ╔══════════════════════════════════════════════════════════════════╗
# ║  MAIN                                                           ║
# ╚══════════════════════════════════════════════════════════════════╝

if __name__ == "__main__":
    print("=" * 65)
    print("  Paper 1 — Publication Figures Generator")
    print("=" * 65)

    make_pca_figure()
    make_tsne_figure()
    make_fpr_heatmap()

    print("\n" + "=" * 65)
    print("  All figures saved to:", OUTPUT_DIR)
    print("=" * 65)

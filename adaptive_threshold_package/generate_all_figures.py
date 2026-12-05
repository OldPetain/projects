"""
Generate ALL missing figures for Paper 1 (Scientific Data).
Reads existing CSVs where possible; trains CNN where needed (ROC, error dist).

Output: results_prediction/figures/

Usage: python generate_all_figures.py
"""
import os, sys, numpy as np, pandas as pd
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.ticker import PercentFormatter
import matplotlib.ticker as mticker

# ── Paths ─────────────────────────────────────────
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
M = os.path.abspath(os.path.join(SCRIPT_DIR, '..'))
FIG_DIR = os.path.join(M, 'methods', 'results_prediction', 'figures')
RES_ADAPT = os.path.join(M, 'methods', 'results_adaptive')
RES_PRED = os.path.join(M, 'methods', 'results_prediction')
RES_CWRU = os.path.join(M, 'methods', 'results_cwru')
RES_CLASS = os.path.join(M, 'methods', 'results')
os.makedirs(FIG_DIR, exist_ok=True)

plt.rcParams.update({
    "font.family": "serif", "font.size": 11,
    "axes.labelsize": 13, "axes.titlesize": 14,
    "legend.fontsize": 9, "figure.dpi": 150, "savefig.dpi": 300,
    "savefig.bbox": "tight",
})

# ╔══════════════════════════════════════════════════════════════╗
# ║  FIGURE A: Threshold k Sensitivity (fix missing PNG)       ║
# ╚══════════════════════════════════════════════════════════════╝
def fig_threshold_k():
    print("[A] Threshold k Sensitivity...")
    df = pd.read_csv(os.path.join(RES_ADAPT, 'threshold_k_full.csv'))
    agg = df.groupby('k').agg(
        f1_mean=('f1', 'mean'), f1_std=('f1', 'std'),
        fpr_mean=('fpr', 'mean'), fpr_std=('fpr', 'std'),
        fnr_mean=('fnr', 'mean'), fnr_std=('fnr', 'std'),
    ).reset_index()

    fig, axes = plt.subplots(1, 2, figsize=(14, 5))

    # Left: F1 + FPR
    ax = axes[0]
    ax.errorbar(agg['k'], agg['f1_mean'], yerr=agg['f1_std'],
                fmt='o-', lw=2, ms=4, label='F1', color='#2ecc71')
    ax.errorbar(agg['k'], agg['fpr_mean'], yerr=agg['fpr_std'],
                fmt='s-', lw=2, ms=4, label='FPR', color='#e74c3c')
    ax.axvline(3.0, color='black', linestyle='--', alpha=0.5, label='k=3 (default)')
    best = agg.loc[agg['f1_mean'].idxmax()]
    ax.axvline(best['k'], color='green', linestyle=':', alpha=0.5,
               label=f'Best k={best["k"]:.2f}')
    ax.set_xlabel('k (threshold = mean + k·std)'); ax.set_ylabel('Score')
    ax.set_title('Threshold Sensitivity (All 17 Experiments)')
    ax.legend(); ax.grid(alpha=0.3)

    # Right: Same vs Cross
    ax = axes[1]
    for cat, label, color in [('e', 'Same-condition', '#2ecc71'), ('g', 'Cross-condition', '#e74c3c')]:
        cat_df = df[df['experiment'].str.startswith(cat)]
        ca = cat_df.groupby('k').agg(f1_mean=('f1', 'mean'), fpr_mean=('fpr', 'mean')).reset_index()
        ax.plot(ca['k'], ca['f1_mean'], 'o-', lw=2, ms=4, label=f'{label} F1', color=color)
        ax.plot(ca['k'], ca['fpr_mean'], 's--', lw=2, ms=4, label=f'{label} FPR', color=color, alpha=0.5)
    ax.axvline(3.0, color='black', linestyle='--', alpha=0.5)
    ax.set_xlabel('k'); ax.set_ylabel('Score')
    ax.set_title('Same vs Cross-Condition'); ax.legend(fontsize=8); ax.grid(alpha=0.3)

    plt.tight_layout()
    fig.savefig(os.path.join(FIG_DIR, 'fig_threshold_k.png'))
    plt.close()
    print(f'  Best k={best["k"]:.2f}  → fig_threshold_k.png')


# ╔══════════════════════════════════════════════════════════════╗
# ║  FIGURE B: Ablation Study                                  ║
# ╚══════════════════════════════════════════════════════════════╝
def fig_ablation():
    print("[B] Ablation Study...")
    df = pd.read_csv(os.path.join(RES_ADAPT, 'ablation_study.csv'))

    fig, axes = plt.subplots(1, 3, figsize=(16, 5))

    for ax, param, title in [
        (axes[0], 'window_size', 'Window Size'),
        (axes[1], 'stride', 'Sliding Stride'),
        (axes[2], 'channels', 'Model Capacity'),
    ]:
        sub = df[df['param'] == param]
        x_labels = [str(v) for v in sub['value']]
        x = np.arange(len(sub))
        w = 0.35
        bars1 = ax.bar(x - w/2, sub['f1'].values, w, color='#2ecc71', label='F1', zorder=3)
        ax2 = ax.twinx()
        bars2 = ax2.bar(x + w/2, sub['fpr'].values, w, color='#e74c3c', label='FPR', alpha=0.7, zorder=3)
        ax.set_xticks(x); ax.set_xticklabels(x_labels)
        ax.set_title(title); ax.set_ylabel('F1 Score')
        ax2.set_ylabel('FPR')
        ax.set_ylim(0, 1.05); ax2.set_ylim(0, 0.3)
        # Add value labels
        for bar, val in zip(bars1, sub['f1'].values):
            ax.text(bar.get_x() + bar.get_width()/2, bar.get_height() + 0.01,
                    f'{val:.3f}', ha='center', fontsize=8, fontweight='bold')
        for bar, val in zip(bars2, sub['fpr'].values):
            ax2.text(bar.get_x() + bar.get_width()/2, bar.get_height() + 0.002,
                     f'{val:.3f}', ha='center', fontsize=8, color='darkred')
        lines1, labels1 = ax.get_legend_handles_labels()
        lines2, labels2 = ax2.get_legend_handles_labels()
        ax.legend(lines1 + lines2, labels1 + labels2, loc='upper right', fontsize=8)
        ax.grid(alpha=0.2, axis='y')

    fig.suptitle('Ablation Study — Hyperparameter Sensitivity (CNN Autoencoder)',
                 fontweight='bold', y=1.02)
    plt.tight_layout()
    fig.savefig(os.path.join(FIG_DIR, 'fig_ablation.png'))
    plt.close()
    print('  → fig_ablation.png')


# ╔══════════════════════════════════════════════════════════════╗
# ║  FIGURE C: Joint Training vs Single-Condition              ║
# ╚══════════════════════════════════════════════════════════════╝
def fig_joint_training():
    print("[C] Joint Training Comparison...")
    df = pd.read_csv(os.path.join(RES_ADAPT, 'joint_training.csv'))

    same = df[df['type'] == 'same']
    cross = df[df['type'] == 'cross']

    fig, ax = plt.subplots(figsize=(8, 6))
    x = np.arange(2); w = 0.35

    # Single-condition values from paper text
    single_same_fpr, single_same_f1 = 0.316, 0.937
    single_cross_fpr, single_cross_f1 = 0.910, 0.801

    bars1 = ax.bar(x - w/2, [single_same_fpr, single_cross_fpr], w,
                   color='#e74c3c', alpha=0.7, label='FPR (Single-Condition)')
    bars2 = ax.bar(x + w/2, [same['fpr'].mean(), cross['fpr'].mean()], w,
                   color='#c0392b', label='FPR (Joint Training)')

    # Value labels
    for bar, val in zip(bars1, [single_same_fpr, single_cross_fpr]):
        ax.text(bar.get_x() + bar.get_width()/2, bar.get_height() + 0.01,
                f'{val:.3f}', ha='center', fontweight='bold', fontsize=11)
    for bar, val in zip(bars2, [same['fpr'].mean(), cross['fpr'].mean()]):
        ax.text(bar.get_x() + bar.get_width()/2, bar.get_height() + 0.01,
                f'{val:.3f}', ha='center', fontweight='bold', fontsize=11)

    ax.set_xticks(x); ax.set_xticklabels(['Same-Condition', 'Cross-Condition'], fontsize=13)
    ax.set_ylabel('False Positive Rate'); ax.set_ylim(0, 1.1)
    ax.set_title('Joint (Multi-Condition) Training Does NOT Solve Cross-Condition FPR',
                 fontweight='bold')
    ax.legend(fontsize=10); ax.grid(alpha=0.2, axis='y')

    # Add annotation
    ax.annotate('Joint training fails\nto reduce FPR', xy=(1, cross['fpr'].mean()),
                xytext=(1.3, 0.5), fontsize=10, color='darkred', fontweight='bold',
                arrowprops=dict(arrowstyle='->', color='red', lw=1.5))

    plt.tight_layout()
    fig.savefig(os.path.join(FIG_DIR, 'fig_joint_training.png'))
    plt.close()
    print('  → fig_joint_training.png')


# ╔══════════════════════════════════════════════════════════════╗
# ║  FIGURE D: Calibration Strategy Comparison                 ║
# ╚══════════════════════════════════════════════════════════════╝
def fig_calibration_strategies():
    print("[D] Calibration Strategy Comparison...")
    df = pd.read_csv(os.path.join(RES_ADAPT, 'calibration_strategies.csv'))

    agg = df.groupby('strategy').agg(
        fpr_mean=('fpr', 'mean'), fpr_std=('fpr', 'std'),
        f1_mean=('f1', 'mean'), f1_std=('f1', 'std'),
    ).reset_index()

    names = {'3sigma': '3-Sigma\n(mean+3σ)', 'percentile99': '99th\nPercentile',
             'max_healthy': 'Maximum\nHealthy Error'}

    fig, ax = plt.subplots(figsize=(8, 6))
    x = np.arange(len(agg)); w = 0.35

    colors_fpr = ['#e74c3c', '#e67e22', '#c0392b']
    colors_f1 = ['#2ecc71', '#27ae60', '#1abc9c']

    for i, (_, row) in enumerate(agg.iterrows()):
        bar = ax.bar(x[i] - w/2, row['fpr_mean'], w/2, color=colors_fpr[i],
                     yerr=row['fpr_std'], capsize=5, label='FPR' if i == 0 else '')
        ax.text(bar[0].get_x() + bar[0].get_width()/2, bar[0].get_height() + 0.002,
                f'{row["fpr_mean"]:.3f}', ha='center', fontsize=9, fontweight='bold')
        bar = ax.bar(x[i] + w/2, row['f1_mean'], w/2, color=colors_f1[i],
                     yerr=row['f1_std'], capsize=5, label='F1' if i == 0 else '')
        ax.text(bar[0].get_x() + bar[0].get_width()/2, bar[0].get_height() - 0.04,
                f'{row["f1_mean"]:.3f}', ha='center', fontsize=9, fontweight='bold', color='white')

    ax.set_xticks(x); ax.set_xticklabels([names[s] for s in agg['strategy']])
    ax.set_ylabel('Score'); ax.set_ylim(0, 1.05)
    ax.set_title('Calibration Strategy Comparison (g1to2, 5 seeds, N=20)', fontweight='bold')
    ax.legend(loc='upper right'); ax.grid(alpha=0.2, axis='y')

    # Highlight best
    best_idx = agg['fpr_mean'].idxmin()
    ax.annotate('BEST: lowest FPR\nwith high F1',
                xy=(best_idx - w/2, agg.loc[best_idx, 'fpr_mean']),
                xytext=(best_idx + 0.5, 0.15),
                arrowprops=dict(arrowstyle='->', color='green', lw=2),
                fontsize=10, color='green', fontweight='bold')

    plt.tight_layout()
    fig.savefig(os.path.join(FIG_DIR, 'fig_calibration_strategies.png'))
    plt.close()
    print('  → fig_calibration_strategies.png')


# ╔══════════════════════════════════════════════════════════════╗
# ║  FIGURE E: CWRU Validation Bar Chart                       ║
# ╚══════════════════════════════════════════════════════════════╝
def fig_cwru():
    print("[E] CWRU Validation...")
    df = pd.read_csv(os.path.join(RES_CWRU, 'cwru_results.csv'))

    source_df = df[df['type'] == 'source']
    adapt20_df = df[df['type'] == 'adapt_20']

    targets = ['1730 RPM', '1750 RPM', '1772 RPM']

    fig, ax = plt.subplots(figsize=(10, 6))
    x = np.arange(len(targets)); w = 0.3

    source_fprs = [float(source_df[source_df['target'] == t]['fpr'].values[0]) for t in targets]
    adapt_fprs = []
    adapt_stds = []
    for t in targets:
        sub = adapt20_df[adapt20_df['target'] == t]
        adapt_fprs.append(float(sub['fpr'].values[0]))
        adapt_stds.append(float(sub['fpr_std'].values[0]) if 'fpr_std' in sub.columns else 0)

    bars1 = ax.bar(x - w/2, source_fprs, w, color='#e74c3c', label='Source Threshold (no calibration)')
    bars2 = ax.bar(x + w/2, adapt_fprs, w, color='#2ecc71', yerr=adapt_stds, capsize=5,
                   label='Adaptive Threshold (N=20)')

    for bar, val in zip(bars1, source_fprs):
        ax.text(bar.get_x() + bar.get_width()/2, bar.get_height() + 0.005,
                f'{val:.3f}', ha='center', fontweight='bold', fontsize=10)
    for bar, val in zip(bars2, adapt_fprs):
        ax.text(bar.get_x() + bar.get_width()/2, bar.get_height() + 0.005,
                f'{val:.3f}', ha='center', fontweight='bold', fontsize=10, color='darkgreen')

    # Reduction percentages
    for i, (s, a) in enumerate(zip(source_fprs, adapt_fprs)):
        reduction = (1 - a/s) * 100
        ax.annotate(f'↓{reduction:.0f}%', xy=(x[i] + w/2, a),
                    xytext=(x[i] + w/2, a + 0.06), ha='center', fontsize=11,
                    fontweight='bold', color='darkgreen')

    ax.set_xticks(x); ax.set_xticklabels(targets, fontsize=12)
    ax.set_ylabel('False Positive Rate'); ax.set_ylim(0, 0.40)
    ax.set_title('CWRU Bearing Dataset — Cross-RPM Validation', fontweight='bold')
    ax.legend(loc='upper right', fontsize=10); ax.grid(alpha=0.2, axis='y')

    plt.tight_layout()
    fig.savefig(os.path.join(FIG_DIR, 'fig_cwru_validation.png'))
    plt.close()
    print('  → fig_cwru_validation.png')


# ╔══════════════════════════════════════════════════════════════╗
# ║  FIGURE F: Classification Model Ranking                    ║
# ╚══════════════════════════════════════════════════════════════╝
def fig_classification_ranking():
    print("[F] Classification Model Ranking...")
    df = pd.read_csv(os.path.join(RES_CLASS, 'all_results.csv'))

    # Overall ranking
    ranking = df.groupby('model').agg(
        acc=('accuracy', 'mean'), f1=('f1', 'mean'),
        duration=('duration', 'mean')
    ).sort_values('f1', ascending=True).reset_index()

    fig, ax = plt.subplots(figsize=(12, 7))
    y = np.arange(len(ranking))
    colors = ['#e74c3c' if f1 < 0.8 else '#f39c12' if f1 < 0.9 else '#2ecc71'
              for f1 in ranking['f1']]

    bars = ax.barh(y, ranking['f1'], color=colors, edgecolor='white', height=0.6)

    for bar, f1, acc in zip(bars, ranking['f1'], ranking['acc']):
        ax.text(bar.get_width() + 0.005, bar.get_y() + bar.get_height()/2,
                f'F1={f1:.4f}  Acc={acc:.4f}', fontsize=9, va='center', fontweight='bold')

    ax.set_yticks(y); ax.set_yticklabels(ranking['model'], fontsize=11)
    ax.set_xlabel('Average F1 Score (17 experiments)'); ax.set_xlim(0, 1.10)
    ax.set_title('Classification — Model Ranking (Sorted by F1)', fontweight='bold')
    ax.grid(alpha=0.2, axis='x')
    ax.axvline(0.9, color='green', linestyle='--', alpha=0.3, label='F1=0.9')
    ax.axvline(0.8, color='orange', linestyle='--', alpha=0.3, label='F1=0.8')
    ax.legend(loc='lower right')

    plt.tight_layout()
    fig.savefig(os.path.join(FIG_DIR, 'fig_classification_ranking.png'))
    plt.close()
    print('  → fig_classification_ranking.png')


# ╔══════════════════════════════════════════════════════════════╗
# ║  FIGURE G: Same vs Cross Condition Gap (per model)         ║
# ╚══════════════════════════════════════════════════════════════╝
def fig_same_vs_cross_gap():
    print("[G] Same vs Cross Condition Gap...")
    df = pd.read_csv(os.path.join(RES_CLASS, 'all_results.csv'))

    same = df[df['category'].notna()]  # adjust based on actual column
    # Identify same vs cross by experiment name
    df['is_same'] = df['experiment'].str.startswith('e')
    same = df[df['is_same']].groupby('model')['f1'].mean()
    cross = df[~df['is_same']].groupby('model')['f1'].mean()
    gap = (same - cross).sort_values()

    fig, ax = plt.subplots(figsize=(10, 7))
    y = np.arange(len(gap))
    colors = ['#e74c3c' if g > 0.2 else '#f39c12' if g > 0.1 else '#2ecc71' for g in gap.values]

    ax.barh(y, gap.values, color=colors, edgecolor='white', height=0.6)
    for i, (model, g) in enumerate(gap.items()):
        ax.text(g + 0.002, i, f'{g:.3f}', va='center', fontweight='bold', fontsize=10)

    ax.set_yticks(y); ax.set_yticklabels(gap.index, fontsize=11)
    ax.set_xlabel('F1 Drop (Same → Cross)'); ax.set_xlim(0, max(gap.values) * 1.25)
    ax.set_title('Cross-Condition Generalization Gap (per Model)', fontweight='bold')
    ax.grid(alpha=0.2, axis='x')
    ax.axvline(0.1, color='orange', linestyle='--', alpha=0.3)
    ax.axvline(0.2, color='red', linestyle='--', alpha=0.3)

    plt.tight_layout()
    fig.savefig(os.path.join(FIG_DIR, 'fig_same_vs_cross_gap.png'))
    plt.close()
    print('  → fig_same_vs_cross_gap.png')


# ╔══════════════════════════════════════════════════════════════╗
# ║  FIGURE H: Cross-Condition Difficulty Heatmap (Accuracy)   ║
# ╚══════════════════════════════════════════════════════════════╝
def fig_cross_difficulty_heatmap():
    print("[H] Cross-Condition Difficulty Heatmap...")
    df = pd.read_csv(os.path.join(RES_CLASS, 'all_results.csv'))
    cross_df = df[df['experiment'].str.startswith('g')]

    # Average accuracy per transfer pair
    avg = cross_df.groupby('experiment')['accuracy'].mean()

    conditions = ['G1', 'G2', 'G3', 'G4']
    matrix = np.zeros((4, 4))
    for i, src in enumerate(conditions):
        for j, dst in enumerate(conditions):
            if src == dst:
                matrix[i, j] = np.nan
            else:
                exp_name = f'g{src[-1].lower()}to{dst[-1]}'
                if exp_name in avg.index:
                    matrix[i, j] = avg[exp_name]

    fig, ax = plt.subplots(figsize=(7, 6))
    masked = np.ma.masked_invalid(matrix)
    im = ax.imshow(masked, cmap='RdYlGn', vmin=0.5, vmax=1.0, aspect='equal')

    for i in range(4):
        for j in range(4):
            if i == j:
                ax.text(j, i, '—', ha='center', va='center', fontsize=18, fontweight='bold', color='gray')
            else:
                val = matrix[i, j]
                color = 'white' if val < 0.75 else 'black'
                ax.text(j, i, f'{val:.3f}', ha='center', va='center', fontsize=14,
                        fontweight='bold', color=color)

    ax.set_xticks(range(4)); ax.set_yticks(range(4))
    ax.set_xticklabels(conditions, fontsize=13)
    ax.set_yticklabels(conditions, fontsize=13)
    ax.set_xlabel('Target (Test) Condition', fontsize=13)
    ax.set_ylabel('Source (Train) Condition', fontsize=13)
    ax.set_title('Cross-Condition Average Accuracy\n(11 Models)', fontweight='bold')
    plt.colorbar(im, ax=ax, label='Accuracy', shrink=0.8)
    plt.tight_layout()
    fig.savefig(os.path.join(FIG_DIR, 'fig_cross_accuracy_heatmap.png'))
    plt.close()
    print('  → fig_cross_accuracy_heatmap.png')


# ╔══════════════════════════════════════════════════════════════╗
# ║  FIGURE I: AUC Summary Bar Chart                           ║
# ╚══════════════════════════════════════════════════════════════╝
def fig_auc_summary():
    print("[I] AUC Summary from existing results...")
    df = pd.read_csv(os.path.join(RES_PRED, 'all_results.csv'))

    # Sort by AUC
    auc_df = df[['model', 'experiment', 'auc']].dropna()
    avg_auc = auc_df.groupby('experiment')['auc'].mean().sort_values()

    fig, ax = plt.subplots(figsize=(14, 6))
    y = np.arange(len(avg_auc))
    colors = ['#2ecc71' if exp.startswith('e') else '#e74c3c' for exp in avg_auc.index]

    ax.barh(y, avg_auc.values, color=colors, edgecolor='white', height=0.6)
    for i, (exp, auc) in enumerate(avg_auc.items()):
        tag = '同' if exp.startswith('e') else '跨'
        ax.text(auc + 0.005, i, f'{auc:.4f} ({tag})', fontsize=9, va='center', fontweight='bold')

    ax.set_yticks(y); ax.set_yticklabels(avg_auc.index, fontsize=10)
    ax.set_xlabel('Average AUC (3 Autoencoder Models)'); ax.set_xlim(0, 1.10)
    ax.set_title('AUC by Experiment (Anomaly Detection)', fontweight='bold')
    ax.grid(alpha=0.2, axis='x')

    # Legend
    from matplotlib.patches import Patch
    ax.legend(handles=[Patch(color='#2ecc71', label='Same-Condition'),
                        Patch(color='#e74c3c', label='Cross-Condition')],
              loc='lower right')

    plt.tight_layout()
    fig.savefig(os.path.join(FIG_DIR, 'fig_auc_summary.png'))
    plt.close()
    print('  → fig_auc_summary.png')


# ╔══════════════════════════════════════════════════════════════╗
# ║  MAIN                                                      ║
# ╚══════════════════════════════════════════════════════════════╝
if __name__ == '__main__':
    print('=' * 60)
    print('  Paper 1 — Generate ALL Figures (from CSV data)')
    print('=' * 60)

    fig_threshold_k()
    fig_ablation()
    fig_joint_training()
    fig_calibration_strategies()
    fig_cwru()
    fig_classification_ranking()
    fig_same_vs_cross_gap()
    fig_cross_difficulty_heatmap()
    fig_auc_summary()

    print('\n' + '=' * 60)
    print(f'  All figures saved to: {FIG_DIR}')
    print('  Files:')
    for f in sorted(os.listdir(FIG_DIR)):
        print(f'    {f}')
    print('=' * 60)
    print('Done. Part A complete (CSV-based figures).')
    print('Run roc_all_experiments.py for ROC curves (needs GPU training).')

"""Generate ROC curves for all 17 experiments (CNN Autoencoder).
Output: results_prediction/figures/roc_<exp>.png + roc_all_combined.png
Usage: python roc_all_experiments.py
"""
import os, sys, numpy as np
import torch, torch.nn as nn, torch.nn.functional as F
from torch.utils.data import DataLoader
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from sklearn.metrics import roc_curve, auc as roc_auc
import pandas as pd

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.abspath(os.path.join(SCRIPT_DIR, '..')))
from sliding_window_dataset import SlidingWindowDataset

METHODS_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, '..'))
FIG_DIR = os.path.join(METHODS_DIR, 'results_prediction', 'figures')
os.makedirs(FIG_DIR, exist_ok=True)
device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
STRIDE = 15

# ---- CNN Autoencoder ----
class CNNAutoEncoder(nn.Module):
    def __init__(self, n_features, channels=(64, 32, 16), kernel=7):
        super().__init__()
        layers = []; in_ch = n_features
        for ch in channels:
            layers.extend([nn.Conv1d(in_ch, ch, kernel, padding=kernel//2),
                           nn.BatchNorm1d(ch), nn.ReLU(), nn.MaxPool1d(2)])
            in_ch = ch
        self.encoder = nn.Sequential(*layers)
        dec = []; rev = list(reversed(channels))
        for i, ch in enumerate(rev[:-1]):
            nxt = rev[i+1] if i+1 < len(rev) else rev[-1]
            dec.extend([nn.ConvTranspose1d(ch, nxt, kernel, stride=2, padding=kernel//2, output_padding=1),
                        nn.BatchNorm1d(nxt), nn.ReLU()])
        self.decoder = nn.Sequential(*dec)
        self.final = nn.Conv1d(channels[0], n_features, kernel, padding=kernel//2)

    def forward(self, x):
        T = x.shape[1]; enc = self.encoder(x.transpose(1, 2))
        dec = self.decoder(enc); out = self.final(dec).transpose(1, 2)
        if out.shape[1] > T: out = out[:, :T, :]
        elif out.shape[1] < T: out = F.pad(out, (0, 0, 0, T-out.shape[1]))
        return out


@torch.no_grad()
def get_errors(model, loader):
    model.eval()
    errs, labels = [], []
    for X_b, y_b in loader:
        recon = model(X_b.to(device))
        e = F.mse_loss(recon, X_b.to(device), reduction='none').mean(dim=(1,2)).cpu().numpy()
        errs.extend(e); labels.extend(y_b.numpy())
    return np.array(errs), np.array(labels)


def train_and_evaluate(exp_name):
    """Train CNN on one experiment, return test errors, labels, and AUC."""
    data = np.load(os.path.join(METHODS_DIR, 'dataset', 'processed', f'{exp_name}.npz'))
    WS = int(data['window_size']); nf = data['X_train'].shape[1]

    Xh = data['X_train'][data['y_train']==0]; yh = data['y_train'][data['y_train']==0]
    Xvh = data['X_val'][data['y_val']==0]; yvh = data['y_val'][data['y_val']==0]
    tr_ds = SlidingWindowDataset(Xh, yh, [(0, len(Xh))], WS, STRIDE)
    v_ds = SlidingWindowDataset(Xvh, yvh, [(0, len(Xvh))], WS, STRIDE)
    te_ds = SlidingWindowDataset(data['X_test'], data['y_test'], data['test_boundaries'], WS, STRIDE)

    model = CNNAutoEncoder(nf).to(device)
    tl = DataLoader(tr_ds, 32, True); vl = DataLoader(v_ds, 32, False)
    opt = torch.optim.Adam(model.parameters(), lr=0.001)
    sched = torch.optim.lr_scheduler.ReduceLROnPlateau(opt, patience=5, factor=0.5)
    best_vl, best_st, pat = float('inf'), None, 0
    for ep in range(100):
        model.train()
        for Xb, _ in tl:
            Xb = Xb.to(device); opt.zero_grad()
            loss = F.mse_loss(model(Xb), Xb); loss.backward(); opt.step()
        model.eval()
        ve = [F.mse_loss(model(Xb.to(device)), Xb.to(device), reduction='none').mean(dim=(1,2)).detach().cpu().numpy() for Xb, _ in vl]
        vl_avg = np.concatenate(ve).mean(); sched.step(vl_avg)
        if vl_avg < best_vl: best_vl = vl_avg; best_st = {k: v.cpu().clone() for k, v in model.state_dict().items()}; pat = 0
        else: pat += 1
        if pat >= 10: break
    model.load_state_dict(best_st)

    test_errs, test_labels = get_errors(model, DataLoader(te_ds, 32, False))
    y_true = (test_labels > 0).astype(int)   # 0=healthy, 1=fault
    fpr, tpr, _ = roc_curve(y_true, test_errs)
    auc_val = roc_auc(fpr, tpr)
    return fpr, tpr, auc_val


# ---- Main: loop all 17 experiments ----
EXPERIMENTS = ['e1', 'e2', 'e3', 'e4', 'e5',
               'g1to2', 'g1to3', 'g1to4',
               'g2to1', 'g2to3', 'g2to4',
               'g3to1', 'g3to2', 'g3to4',
               'g4to1', 'g4to2', 'g4to3']

all_roc_data = []

for exp in EXPERIMENTS:
    print(f'Processing {exp}...')
    fpr, tpr, auc_val = train_and_evaluate(exp)
    all_roc_data.append({'experiment': exp, 'fpr': fpr, 'tpr': tpr, 'auc': auc_val})

    # ---- Individual ROC plot ----
    fig, ax = plt.subplots(figsize=(7, 6))
    ax.plot(fpr, tpr, 'b-', lw=2, label=f'CNN AE (AUC = {auc_val:.4f})')
    ax.plot([0, 1], [0, 1], 'k--', alpha=0.4, label='Random (AUC = 0.5)')
    ax.fill_between(fpr, tpr, alpha=0.1, color='blue')
    ax.set_xlabel('False Positive Rate', fontsize=12)
    ax.set_ylabel('True Positive Rate', fontsize=12)
    ax.set_title(f'ROC Curve — {exp}', fontsize=13, fontweight='bold')
    ax.legend(loc='lower right', fontsize=10)
    ax.grid(alpha=0.3)
    ax.set_xlim(0, 1); ax.set_ylim(0, 1.02)
    plt.tight_layout()
    fig.savefig(os.path.join(FIG_DIR, f'roc_{exp}.png'), dpi=150, bbox_inches='tight')
    plt.close(fig)
    print(f'  AUC={auc_val:.4f}  saved → roc_{exp}.png')

# ---- Save AUC summary CSV ----
summary = pd.DataFrame([{'experiment': d['experiment'], 'auc': d['auc']} for d in all_roc_data])
summary.to_csv(os.path.join(FIG_DIR, 'roc_auc_summary.csv'), index=False)

# ---- Combined figure: 4×4 subplots (exclude e5 = 16 exp for clean 4×4) ----
EXPS_4x4 = ['e1', 'e2', 'e3', 'e4',
            'g1to2', 'g1to3', 'g1to4', 'g2to1',
            'g2to3', 'g2to4', 'g3to1', 'g3to2',
            'g3to4', 'g4to1', 'g4to2', 'g4to3']
# e5 excluded from grid (odd one out), shown separately

fig, axes = plt.subplots(4, 4, figsize=(20, 20))
for idx, (exp, ax) in enumerate(zip(EXPS_4x4, axes.flat)):
    d = all_roc_data[EXPERIMENTS.index(exp)]
    ax.plot(d['fpr'], d['tpr'], 'b-', lw=1.5, label=f'AUC={d["auc"]:.4f}')
    ax.plot([0, 1], [0, 1], 'k--', alpha=0.3, lw=0.8)
    ax.fill_between(d['fpr'], d['tpr'], alpha=0.08, color='blue')
    is_cross = exp.startswith('g')
    bg = '#fff5f5' if is_cross else '#f5fff5'
    ax.set_facecolor(bg)
    ax.set_title(exp, fontsize=11, fontweight='bold',
                 color='#c0392b' if is_cross else '#27ae60')
    ax.set_xlim(0, 1); ax.set_ylim(0, 1.02)
    ax.grid(alpha=0.2)
    ax.legend(fontsize=7, loc='lower right')

fig.suptitle('ROC Curves — All 16 Experiments (CNN Autoencoder)',
             fontsize=16, fontweight='bold', y=1.01)
plt.tight_layout()
fig.savefig(os.path.join(FIG_DIR, 'roc_all_combined.png'), dpi=200, bbox_inches='tight')
plt.close(fig)
print(f'\nCombined figure saved → roc_all_combined.png')

# ---- Cross-condition only comparison (12 tasks in one plot) ----
cross_data = [d for d in all_roc_data if d['experiment'].startswith('g')]
fig, ax = plt.subplots(figsize=(12, 10))
colors = plt.cm.tab20(np.linspace(0, 1, len(cross_data)))
for d, c in zip(cross_data, colors):
    ax.plot(d['fpr'], d['tpr'], lw=1.8, color=c, label=f"{d['experiment']} (AUC={d['auc']:.3f})", alpha=0.85)
ax.plot([0, 1], [0, 1], 'k--', alpha=0.3, lw=1)
ax.set_xlabel('False Positive Rate', fontsize=13)
ax.set_ylabel('True Positive Rate', fontsize=13)
ax.set_title('ROC Curves — 12 Cross-Condition Transfer Tasks', fontsize=14, fontweight='bold')
ax.legend(loc='lower right', fontsize=8, ncol=2)
ax.grid(alpha=0.25)
ax.set_xlim(0, 1); ax.set_ylim(0, 1.02)
plt.tight_layout()
fig.savefig(os.path.join(FIG_DIR, 'roc_cross_condition.png'), dpi=200, bbox_inches='tight')
plt.close(fig)
print(f'Cross-condition combined saved → roc_cross_condition.png')

# ---- Same-condition only (e1-e5) ----
same_data = [d for d in all_roc_data if d['experiment'].startswith('e')]
fig, ax = plt.subplots(figsize=(8, 7))
colors_same = ['#27ae60', '#2ecc71', '#1abc9c', '#16a085', '#3498db']
for d, c in zip(same_data, colors_same):
    ax.plot(d['fpr'], d['tpr'], lw=2, color=c, label=f"{d['experiment']} (AUC={d['auc']:.4f})")
ax.plot([0, 1], [0, 1], 'k--', alpha=0.3, lw=1)
ax.set_xlabel('False Positive Rate', fontsize=13)
ax.set_ylabel('True Positive Rate', fontsize=13)
ax.set_title('ROC Curves — 5 Same-Condition Experiments', fontsize=14, fontweight='bold')
ax.legend(loc='lower right', fontsize=10)
ax.grid(alpha=0.25)
ax.set_xlim(0, 1); ax.set_ylim(0, 1.02)
plt.tight_layout()
fig.savefig(os.path.join(FIG_DIR, 'roc_same_condition.png'), dpi=200, bbox_inches='tight')
plt.close(fig)
print(f'Same-condition combined saved → roc_same_condition.png')

# ---- Print summary ----
print('\n' + '='*60)
print('AUC Summary (sorted by AUC):')
print('='*60)
for d in sorted(all_roc_data, key=lambda x: x['auc'], reverse=True):
    tag = '同工况' if d['experiment'].startswith('e') else '跨工况'
    print(f'  {d["experiment"]:6s}  AUC={d["auc"]:.4f}  ({tag})')

avg_all = np.mean([d['auc'] for d in all_roc_data])
avg_same = np.mean([d['auc'] for d in same_data])
avg_cross = np.mean([d['auc'] for d in cross_data])
print(f'\n  全部17实验平均 AUC: {avg_all:.4f}')
print(f'  同工况 (5个) 平均 AUC: {avg_same:.4f}')
print(f'  跨工况 (12个) 平均 AUC: {avg_cross:.4f}')
print('\nDone.')

"""Generate analysis plots for prediction benchmark results.
Usage: python analysis_plots.py
"""
import os, sys, numpy as np
import torch, torch.nn as nn, torch.nn.functional as F
from torch.utils.data import DataLoader
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from sklearn.metrics import roc_curve, auc as roc_auc, accuracy_score, f1_score, confusion_matrix
import pandas as pd

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.abspath(os.path.join(SCRIPT_DIR, '..')))
from sliding_window_dataset import SlidingWindowDataset

METHODS_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, '..'))
RESULTS = os.path.join(METHODS_DIR, 'results_prediction')
FIG_DIR = os.path.join(RESULTS, 'figures')
os.makedirs(FIG_DIR, exist_ok=True)
device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')

# ---- Define CNN Autoencoder locally ----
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
        T = x.shape[1]; enc = self.encoder(x.transpose(1,2))
        dec = self.decoder(enc); out = self.final(dec).transpose(1,2)
        if out.shape[1] > T: out = out[:, :T, :]
        elif out.shape[1] < T: out = F.pad(out, (0,0,0,T-out.shape[1]))
        return out

# ---- Helper ----
@torch.no_grad()
def get_errors(model, loader):
    model.eval(); errs, labels = [], []
    for X_b, y_b in loader:
        recon = model(X_b.to(device))
        e = F.mse_loss(recon, X_b.to(device), reduction='none').mean(dim=(1,2)).cpu().numpy()
        errs.extend(e); labels.extend((y_b>0).int().numpy())
    return np.array(errs), np.array(labels)

# ---- Load data ----
STRIDE_VAL = 15
EXP = 'e1'
data = np.load(os.path.join(METHODS_DIR, 'dataset', 'processed', f'{EXP}.npz'))
WS = int(data['window_size']); n_feat = data['X_train'].shape[1]
Xtr_h = data['X_train'][data['y_train']==0]; ytr_h = data['y_train'][data['y_train']==0]
Xv_h = data['X_val'][data['y_val']==0]; yv_h = data['y_val'][data['y_val']==0]
tr_ds = SlidingWindowDataset(Xtr_h, ytr_h, [(0,len(Xtr_h))], WS, STRIDE_VAL)
v_ds = SlidingWindowDataset(Xv_h, yv_h, [(0,len(Xv_h))], WS, STRIDE_VAL)
te_ds = SlidingWindowDataset(data['X_test'], data['y_test'], data['test_boundaries'], WS, STRIDE_VAL)
print(f'Data: train={len(tr_ds)} val={len(v_ds)} test={len(te_ds)}')

# ---- Train CNN ----
tl = DataLoader(tr_ds, 32, True); vl = DataLoader(v_ds, 32, False); tstl = DataLoader(te_ds, 32, False)
model = CNNAutoEncoder(n_feat).to(device)
opt = torch.optim.Adam(model.parameters(), lr=0.001)
sched = torch.optim.lr_scheduler.ReduceLROnPlateau(opt, patience=5, factor=0.5)
best_vl, best_st, pat = float('inf'), None, 0
for ep in range(100):
    model.train()
    for X_b, _ in tl:
        X_b = X_b.to(device); opt.zero_grad()
        loss = F.mse_loss(model(X_b), X_b); loss.backward(); opt.step()
    model.eval()
    ve = [F.mse_loss(model(X_b.to(device)),X_b.to(device),reduction='none').mean(dim=(1,2)).detach().cpu().numpy() for X_b,_ in vl]
    vl_avg = np.concatenate(ve).mean(); sched.step(vl_avg)
    if vl_avg < best_vl: best_vl=vl_avg; best_st={k:v.cpu().clone() for k,v in model.state_dict().items()}; pat=0
    else: pat+=1
    if ep%10==0: print(f'  Epoch {ep}: val_mse={vl_avg:.6f}')
    if pat>=10: break
model.load_state_dict(best_st)

# ---- 1. Error Distribution ----
v_errs, _ = get_errors(model, vl); te_errs, te_labels = get_errors(model, tstl)
th_3s = v_errs.mean() + 3*v_errs.std()
fig, axes = plt.subplots(1, 2, figsize=(13, 5))
ax = axes[0]
bins = np.linspace(min(te_errs.min(),v_errs.min()), max(te_errs.max(),v_errs.max()), 60)
ax.hist(te_errs[te_labels==0], bins=bins, alpha=0.6, label='Healthy (test)', color='#2ecc71', density=True)
ax.hist(te_errs[te_labels==1], bins=bins, alpha=0.6, label='Fault (test)', color='#e74c3c', density=True)
ax.axvline(th_3s, color='black', linestyle='--', lw=2, label=f'Threshold (3σ) = {th_3s:.4f}')
ax.set_xlabel('Reconstruction MSE'); ax.set_ylabel('Density')
ax.set_title(f'CNN Autoencoder — {EXP} Error Distribution'); ax.legend(); ax.grid(alpha=0.3)

# ---- 2. ROC ----
ax = axes[1]
fpr, tpr, _ = roc_curve(te_labels, te_errs); auc_val = roc_auc(fpr, tpr)
ax.plot(fpr, tpr, 'b-', lw=2, label=f'CNN AE (AUC={auc_val:.4f})')
ax.plot([0,1],[0,1],'k--',alpha=0.5,label='Random')
# Mark 3-sigma operating point
th_idx = int(np.searchsorted(np.sort(te_errs), th_3s)/len(te_errs)*len(fpr))
th_idx = min(th_idx, len(fpr)-1)
ax.scatter([fpr[th_idx]],[tpr[th_idx]],c='red',s=120,zorder=5,marker='*',
           label=f'3σ (FPR={fpr[th_idx]:.3f}, TPR={tpr[th_idx]:.3f})')
ax.set_xlabel('False Positive Rate'); ax.set_ylabel('True Positive Rate')
ax.set_title(f'CNN Autoencoder — {EXP} ROC Curve'); ax.legend(); ax.grid(alpha=0.3)
plt.tight_layout()
plt.savefig(os.path.join(FIG_DIR,f'analysis_{EXP}.png'), dpi=150, bbox_inches='tight')
print(f'Saved: analysis_{EXP}.png')

# ---- 3. Threshold Sensitivity ----
ks = np.arange(0.5, 6.0, 0.25)
sens = []
for k in ks:
    th = v_errs.mean() + k*v_errs.std(); pred = (te_errs>th).astype(int)
    cm = confusion_matrix(te_labels, pred)
    sens.append({'k':k, 'acc':accuracy_score(te_labels,pred),
        'f1':f1_score(te_labels,pred,zero_division=0),
        'fpr':cm[0,1]/max(1,cm[0].sum()), 'fnr':cm[1,0]/max(1,cm[1].sum()), 'threshold':th})
sf = pd.DataFrame(sens)
sf.to_csv(os.path.join(FIG_DIR,f'sensitivity_{EXP}.csv'), index=False)

fig2, ax2 = plt.subplots(figsize=(10,6))
ax2.plot(sf['k'], sf['f1'], 'b-o', lw=2, ms=4, label='F1')
ax2.plot(sf['k'], sf['acc'], 'g-s', lw=2, ms=4, label='Accuracy')
ax2.plot(sf['k'], sf['fpr'], 'r--', lw=2, ms=4, label='FPR (False Alarm)')
best = sf.loc[sf['f1'].idxmax()]
ax2.axvline(best['k'], color='black', linestyle=':', alpha=0.7, label=f'Best k={best["k"]:.2f} (F1={best["f1"]:.4f})')
ax2.axvline(3.0, color='orange', linestyle='--', alpha=0.7)
ax2.set_xlabel('k (threshold = mean + k×std)'); ax2.set_ylabel('Score')
ax2.set_title(f'Threshold Sensitivity — {EXP}'); ax2.legend(); ax2.grid(alpha=0.3); ax2.set_ylim(0,1.05)
plt.tight_layout()
plt.savefig(os.path.join(FIG_DIR,f'sensitivity_{EXP}.png'), dpi=150, bbox_inches='tight')
print(f'Saved: sensitivity_{EXP}.png')
print(f'\nBest k={best["k"]:.2f} F1={best["f1"]:.4f} FPR={best["fpr"]:.4f} (cf. 3σ F1={sf[sf["k"]==3.0]["f1"].values[0]:.4f})')
print('Done.')

"""Cross-condition adaptive threshold calibration.
Core contribution: recalibrate threshold with few target-condition healthy samples
dramatically reduces FPR in cross-condition scenarios.

Usage: python adaptive_threshold.py
Output: ../../results/reproduction/adaptive/
"""
import os, sys, json, time, numpy as np, torch, torch.nn as nn, torch.nn.functional as F
from torch.utils.data import DataLoader
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
import pandas as pd

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, '..', '..'))
CODE_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, '..'))
sys.path.insert(0, CODE_DIR)
from sliding_window_dataset import SlidingWindowDataset

DATASET_DIR = os.path.abspath(os.environ.get(
    'DATASET_DIR',
    os.path.join(PROJECT_ROOT, 'dataset', 'processed')
))
OUT_DIR = os.path.abspath(os.environ.get(
    'OUTPUT_DIR',
    os.path.join(PROJECT_ROOT, 'results', 'reproduction', 'adaptive')
))
os.makedirs(OUT_DIR, exist_ok=True)
device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
STRIDE_VAL = int(os.environ.get('STRIDE', 15))

def _parse_int_list(name, default):
    raw = os.environ.get(name)
    if not raw:
        return default
    return [int(x.strip()) for x in raw.split(',') if x.strip()]

CALIBRATION_SIZES = _parse_int_list('CALIBRATION_SIZES', [0, 5, 10, 20, 50, 100])
N_REPEATS = int(os.environ.get('N_REPEATS', 5))
K = float(os.environ.get('K', 3))  # 3-sigma by default

def load_exp_data(exp_name):
    path = os.path.join(DATASET_DIR, f'{exp_name}.npz')
    if not os.path.exists(path):
        raise FileNotFoundError(
            f'Dataset not found: {path}\n'
            f'Please set DATASET_DIR or run from the project checkout.'
        )
    return np.load(path)

# ---- CNN Model ----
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

# Train or load model
def get_model_and_data(exp_name):
    """Train CNN on source-condition healthy data. Return model, threshold, datasets."""
    data = load_exp_data(exp_name)
    WS = int(data['window_size']); nf = data['X_train'].shape[1]

    Xh = data['X_train'][data['y_train']==0]; yh = data['y_train'][data['y_train']==0]
    Xvh = data['X_val'][data['y_val']==0]; yvh = data['y_val'][data['y_val']==0]
    tr_ds = SlidingWindowDataset(Xh, yh, [(0,len(Xh))], WS, STRIDE_VAL)
    v_ds = SlidingWindowDataset(Xvh, yvh, [(0,len(Xvh))], WS, STRIDE_VAL)
    te_ds = SlidingWindowDataset(data['X_test'], data['y_test'], data['test_boundaries'], WS, STRIDE_VAL)

    # Train
    model = CNNAutoEncoder(nf).to(device)
    tl = DataLoader(tr_ds, 32, True); vl = DataLoader(v_ds, 32, False)
    opt = torch.optim.Adam(model.parameters(), lr=0.001)
    sched = torch.optim.lr_scheduler.ReduceLROnPlateau(opt, patience=5, factor=0.5)
    best_vl, best_st, pat = float('inf'), None, 0
    for ep in range(100):
        model.train()
        for Xb, _ in tl: Xb = Xb.to(device); opt.zero_grad(); loss = F.mse_loss(model(Xb), Xb); loss.backward(); opt.step()
        model.eval()
        ve = [F.mse_loss(model(Xb.to(device)), Xb.to(device), reduction='none').mean(dim=(1,2)).detach().cpu().numpy() for Xb, _ in vl]
        vl_avg = np.concatenate(ve).mean(); sched.step(vl_avg)
        if vl_avg < best_vl: best_vl = vl_avg; best_st = {k: v.cpu().clone() for k, v in model.state_dict().items()}; pat = 0
        else: pat += 1
        if pat >= 10: break
    model.load_state_dict(best_st)

    # Source-condition threshold
    @torch.no_grad()
    def get_errors(loader):
        model.eval(); errs, lbls = [], []
        for Xb, yb in loader:
            recon = model(Xb.to(device))
            errs.extend(F.mse_loss(recon, Xb.to(device), reduction='none').mean(dim=(1,2)).detach().cpu().numpy())
            lbls.extend(yb.numpy())
        return np.array(errs), np.array(lbls)

    return model, te_ds, nf, WS

@torch.no_grad()
def get_test_errors(model, te_ds):
    """Get MSE and labels for all test windows."""
    model.eval()
    all_errs, all_labels = [], []
    loader = DataLoader(te_ds, 32, False)
    for Xb, yb in loader:
        recon = model(Xb.to(device))
        all_errs.extend(F.mse_loss(recon, Xb.to(device), reduction='none').mean(dim=(1,2)).detach().cpu().numpy())
        all_labels.extend(yb.numpy())
    return np.array(all_errs), np.array(all_labels)

def calibrate_and_evaluate(test_errs, test_labels, healthy_indices, calib_size, seed):
    """Recalibrate threshold with calib_size healthy samples, evaluate."""
    rng = np.random.RandomState(seed)
    calib_idx = rng.choice(healthy_indices, size=min(calib_size, len(healthy_indices)), replace=False)
    calib_mse = test_errs[calib_idx]
    th = calib_mse.mean() + K * calib_mse.std()

    y_true = (test_labels > 0).astype(int)
    y_pred = (test_errs > th).astype(int)
    from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, confusion_matrix
    cm = confusion_matrix(y_true, y_pred)
    return {
        'threshold': float(th),
        'accuracy': accuracy_score(y_true, y_pred),
        'precision': precision_score(y_true, y_pred, zero_division=0),
        'recall': recall_score(y_true, y_pred, zero_division=0),
        'f1': f1_score(y_true, y_pred, zero_division=0),
        'fpr': float(cm[0,1]/max(1, cm[0].sum())),
        'fnr': float(cm[1,0]/max(1, cm[1].sum())),
    }

# ---- Main ----
cross_exps = ['g1to2','g1to3','g1to4','g2to1','g2to3','g2to4',
              'g3to1','g3to2','g3to4','g4to1','g4to2','g4to3']
# Also include same-condition for baseline comparison
all_exps = ['e1','e2','e3','e4','e5'] + cross_exps
if os.environ.get('EXPERIMENTS'):
    all_exps = [x.strip() for x in os.environ['EXPERIMENTS'].split(',') if x.strip()]

print(f'Device: {device}')
print(f'Dataset dir: {DATASET_DIR}')
print(f'Output dir: {OUT_DIR}')
print(f'Experiments: {", ".join(all_exps)}')
print(f'Calibration sizes: {CALIBRATION_SIZES}, repeats={N_REPEATS}, k={K}, stride={STRIDE_VAL}')

all_results = []

for exp in all_exps:
    print(f'\n{"="*50}')
    print(f'Experiment: {exp}')
    model, te_ds, nf, WS = get_model_and_data(exp)
    test_errs, test_labels = get_test_errors(model, te_ds)

    # Identify healthy windows in test set
    healthy_idx = np.where(test_labels == 0)[0]
    n_healthy = len(healthy_idx)
    print(f'Test: {len(test_labels)} windows, healthy={n_healthy}, fault={(test_labels>0).sum()}')

    # Baseline (no calibration: source threshold from validation)
    # We need val errors for baseline - recompute from validation set
    data = load_exp_data(exp)
    Xvh = data['X_val'][data['y_val']==0]; yvh = data['y_val'][data['y_val']==0]
    v_ds = SlidingWindowDataset(Xvh, yvh, [(0,len(Xvh))], int(data['window_size']), STRIDE_VAL)
    @torch.no_grad()
    def get_val_errors():
        model.eval(); errs = []
        for Xb, _ in DataLoader(v_ds, 32, False):
            recon = model(Xb.to(device))
            errs.extend(F.mse_loss(recon, Xb.to(device), reduction='none').mean(dim=(1,2)).detach().cpu().numpy())
        return np.array(errs)
    v_errs = get_val_errors()
    source_th = v_errs.mean() + K * v_errs.std()

    # Evaluate baseline
    y_true = (test_labels > 0).astype(int)
    y_pred_base = (test_errs > source_th).astype(int)
    from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, confusion_matrix
    cm0 = confusion_matrix(y_true, y_pred_base)
    base_result = {
        'experiment': exp, 'calib_size': 0, 'seed': 0,
        'threshold': float(source_th),
        'accuracy': accuracy_score(y_true, y_pred_base),
        'f1': f1_score(y_true, y_pred_base, zero_division=0),
        'fpr': float(cm0[0,1]/max(1, cm0[0].sum())),
        'fnr': float(cm0[1,0]/max(1, cm0[1].sum())),
    }
    all_results.append(base_result)
    print(f'  Baseline (source th={source_th:.4f}): FPR={base_result["fpr"]:.4f} F1={base_result["f1"]:.4f}')

    # Adaptive calibration: vary calib size and repeat
    for calib_size in CALIBRATION_SIZES:
        if calib_size == 0: continue  # already done
        if calib_size > n_healthy:
            print(f'  Calib={calib_size}: insufficient healthy ({n_healthy})')
            continue

        seed_results = []
        for seed in range(N_REPEATS):
            r = calibrate_and_evaluate(test_errs, test_labels, healthy_idx, calib_size, seed)
            r.update({'experiment': exp, 'calib_size': calib_size, 'seed': seed})
            all_results.append(r)
            seed_results.append(r)

        avg_fpr = np.mean([r['fpr'] for r in seed_results])
        avg_f1 = np.mean([r['f1'] for r in seed_results])
        print(f'  Calib={calib_size:>3d}: FPR={avg_fpr:.4f} F1={avg_f1:.4f} (avg over {N_REPEATS} seeds)')

# Save
df = pd.DataFrame(all_results)
df.to_csv(os.path.join(OUT_DIR, 'adaptive_threshold_results.csv'), index=False)

# ---- Summary ----
print('\n' + '='*60)
print('SUMMARY: Cross-Condition Adaptive Threshold')
print('='*60)
cross_df = df[df['experiment'].isin(cross_exps)]

# Group by calibration size
for cs in [0, 5, 10, 20, 50, 100]:
    sub = cross_df[cross_df['calib_size']==cs]
    if len(sub):
        print(f'Calib={cs:>3d}: FPR={sub["fpr"].mean():.4f}±{sub["fpr"].std():.4f}  F1={sub["f1"].mean():.4f}±{sub["f1"].std():.4f}  Acc={sub["accuracy"].mean():.4f}')

# ---- Plot ----
fig, axes = plt.subplots(1, 2, figsize=(14, 5))

# Aggregate per calib size across all cross-condition exps
calib_means = cross_df.groupby('calib_size').agg({'fpr': ['mean', 'std'], 'f1': ['mean', 'std'], 'accuracy': 'mean'}).reset_index()
calib_means.columns = ['calib_size', 'fpr_mean', 'fpr_std', 'f1_mean', 'f1_std', 'acc_mean']

ax = axes[0]
ax.errorbar(calib_means['calib_size'], calib_means['fpr_mean'], yerr=calib_means['fpr_std'],
            fmt='o-', capsize=5, lw=2, markersize=8, color='#e74c3c', label='FPR')
ax.errorbar(calib_means['calib_size'], calib_means['f1_mean'], yerr=calib_means['f1_std'],
            fmt='s-', capsize=5, lw=2, markersize=8, color='#2ecc71', label='F1')
ax.axhline(0.1, color='red', linestyle=':', alpha=0.3, label='Target FPR=10%')
ax.set_xlabel('Calibration Samples (target-condition healthy)'); ax.set_ylabel('Score')
ax.set_title('Cross-Condition: Adaptive Threshold Effect'); ax.legend(); ax.grid(alpha=0.3)
ax.set_ylim(0, 1.05)

# Per-experiment FPR curves
ax = axes[1]
for exp in cross_exps:
    edf = cross_df[(cross_df['experiment']==exp) & (cross_df['calib_size'].isin([0,5,10,20,50,100]))]
    if len(edf) < 2: continue
    mean_fpr = edf.groupby('calib_size')['fpr'].mean()
    ax.plot(mean_fpr.index, mean_fpr.values, '-o', ms=4, alpha=0.7, label=exp)
ax.axhline(0.1, color='red', linestyle=':', alpha=0.3)
ax.set_xlabel('Calibration Samples'); ax.set_ylabel('FPR')
ax.set_title('Per-Experiment FPR Improvement'); ax.grid(alpha=0.3); ax.set_ylim(-0.05, 1.1)

plt.tight_layout()
plt.savefig(os.path.join(OUT_DIR, 'adaptive_threshold.png'), dpi=150)
print(f'\nSaved: adaptive_threshold.png')
print(f'Saved: adaptive_threshold_results.csv')
print('Done.')

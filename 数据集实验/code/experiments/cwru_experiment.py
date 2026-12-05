"""CWRU cross-RPM anomaly detection. DE48 data, stride=50 for speed."""
import os, sys, numpy as np, torch, torch.nn as nn, torch.nn.functional as F, pandas as pd
from torch.utils.data import DataLoader
from sklearn.metrics import accuracy_score, f1_score, confusion_matrix

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.abspath(os.path.join(SCRIPT_DIR, '..')))
from sliding_window_dataset import SlidingWindowDataset

device = torch.device('cuda'); METHODS_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, '..'))
OUT_DIR = os.path.join(METHODS_DIR, 'results_cwru'); os.makedirs(OUT_DIR, exist_ok=True)
CWRU = os.path.join(METHODS_DIR, '..', 'data', 'CWRU_raw', 'Data')
WINDOW, STRIDE, K = 1024, 50, 3  # stride=50 for speed (~3K windows per RPM)

class CNN(nn.Module):
    def __init__(self, nf, channels=(64, 32, 16), kernel=7):
        super().__init__()
        lyrs = []; ic = nf
        for c in channels:
            lyrs.extend([nn.Conv1d(ic, c, kernel, padding=kernel//2), nn.BatchNorm1d(c), nn.ReLU(), nn.MaxPool1d(2)])
            ic = c
        self.enc = nn.Sequential(*lyrs)
        dec = []; rev = list(reversed(channels))
        for i, c in enumerate(rev[:-1]):
            nx = rev[i+1] if i+1 < len(rev) else rev[-1]
            dec.extend([nn.ConvTranspose1d(c, nx, kernel, 2, kernel//2, 1), nn.BatchNorm1d(nx), nn.ReLU()])
        self.dec = nn.Sequential(*dec)
        self.final = nn.Conv1d(channels[0], nf, kernel, padding=kernel//2)
    def forward(self, x):
        T = x.shape[1]; o = self.final(self.dec(self.enc(x.transpose(1,2)))).transpose(1,2)
        if o.shape[1] > T: o = o[:, :T, :]
        elif o.shape[1] < T: o = F.pad(o, (0, 0, 0, T-o.shape[1]))
        return o

def load_de48(rpm_dir, max_per_file=80000):
    """Load DE48 files, return (X_contig, y_contig). label: 0=B, 1=IR, 2=OR."""
    Xp, yp, bounds = [], [], []; offset = 0; lbls = {}
    for f in sorted(os.listdir(rpm_dir)):
        if 'DE48' not in f: continue
        parts = f.replace('.npz','').split('_')
        ftype = parts[1]
        if ftype == 'B': label = 0
        elif ftype == 'IR': label = 1
        elif ftype == 'OR': label = 2
        else: continue
        lbls[label] = f'{ftype}_{parts[2]}'
        sig = np.load(os.path.join(rpm_dir, f))['DE'].flatten().astype(np.float32)[:max_per_file]
        Xp.append(sig.reshape(-1, 1)); yp.append(np.full(len(sig), label, dtype=np.int64))
        bounds.append((offset, offset + len(sig))); offset += len(sig)
    return np.concatenate(Xp), np.concatenate(yp), bounds, lbls

# Source: 1797 RPM
print('Loading 1797 RPM (source)...')
X_s, y_s, _, lbl_map = load_de48(os.path.join(CWRU, '1797 RPM'))
Xh = X_s[y_s==0]; yh = y_s[y_s==0]
sp = int(len(Xh)*0.8)
tr_ds = SlidingWindowDataset(Xh[:sp], yh[:sp], [(0,sp)], WINDOW, STRIDE)
v_ds = SlidingWindowDataset(Xh[sp:], yh[sp:], [(0,len(Xh)-sp)], WINDOW, STRIDE)
print(f'Train: {len(tr_ds)} windows, Val: {len(v_ds)} windows, Features: {X_s.shape[1]}')

# Train
model = CNN(1).to(device)
tl = DataLoader(tr_ds, 32, True); vl = DataLoader(v_ds, 32, False)
opt = torch.optim.Adam(model.parameters(), lr=0.001)
sched = torch.optim.lr_scheduler.ReduceLROnPlateau(opt, patience=5, factor=0.5)
best_vl, best_st, pat = float('inf'), None, 0
for ep in range(100):
    model.train()
    for Xb, _ in tl: Xb = Xb.to(device); opt.zero_grad(); loss = F.mse_loss(model(Xb), Xb); loss.backward(); opt.step()
    model.eval()
    ve = [F.mse_loss(model(Xb.to(device)), Xb.to(device), reduction='none').mean(dim=(1,2)).detach().cpu().numpy() for Xb, _ in vl]
    va = np.concatenate(ve).mean(); sched.step(va)
    if va < best_vl: best_vl = va; best_st = {k: v.cpu().clone() for k, v in model.state_dict().items()}; pat = 0
    else: pat += 1
    if ep % 20 == 0: print(f'  Ep {ep}: val_mse={va:.6f}')
    if pat >= 10: break
model.load_state_dict(best_st)

@torch.no_grad()
def get_errs(loader):
    model.eval(); errs, lbls = [], []
    for Xb, yb in loader:
        r = model(Xb.to(device)); errs.extend(F.mse_loss(r, Xb.to(device), reduction='none').mean(dim=(1,2)).detach().cpu().numpy()); lbls.extend(yb.numpy())
    return np.array(errs), np.array(lbls)

v_errs, _ = get_errs(vl)
src_th = v_errs.mean() + K * v_errs.std()
print(f'Source th: {src_th:.6f}')

all_results = []

for tgt_rpm in ['1797 RPM', '1730 RPM', '1750 RPM', '1772 RPM']:
    print(f'\nTarget: {tgt_rpm}')
    X_t, y_t, t_b, _ = load_de48(os.path.join(CWRU, tgt_rpm))
    te_ds = SlidingWindowDataset(X_t, y_t, t_b, WINDOW, STRIDE)
    te_loader = DataLoader(te_ds, 32, False)
    te_errs, te_labels = get_errs(te_loader)
    y_true = (te_labels > 0).astype(int)
    cross = (tgt_rpm != '1797 RPM')
    print(f'  Test: {len(te_ds)}w H={(te_labels==0).sum()} F={(te_labels>0).sum()}')

    # Source threshold
    sp = (te_errs > src_th).astype(int); cm = confusion_matrix(y_true, sp)
    all_results.append({'target': tgt_rpm, 'type': 'source', 'fpr': float(cm[0,1]/max(1,cm[0].sum())),
        'f1': f1_score(y_true, sp, zero_division=0), 'acc': accuracy_score(y_true, sp)})
    r = all_results[-1]; print('  Source: FPR={:.4f} F1={:.4f}'.format(r['fpr'], r['f1']))

    if cross:
        hi = np.where(te_labels == 0)[0]
        for cn in [5, 10, 20, 50, 100]:
            sfpr, sf1 = [], []
            for sd in range(5):
                ci = np.random.RandomState(sd).choice(hi, min(cn, len(hi)), replace=False)
                th = te_errs[ci].mean() + K * te_errs[ci].std()
                ap = (te_errs > th).astype(int); cm = confusion_matrix(y_true, ap)
                sfpr.append(float(cm[0,1]/max(1,cm[0].sum())))
                sf1.append(f1_score(y_true, ap, zero_division=0))
            all_results.append({'target': tgt_rpm, 'type': f'adapt_{cn}',
                'fpr': np.mean(sfpr), 'fpr_std': np.std(sfpr),
                'f1': np.mean(sf1), 'f1_std': np.std(sf1)})
            print(f'  Adapt({cn:>3d}): FPR={np.mean(sfpr):.4f}+/-{np.std(sfpr):.4f} F1={np.mean(sf1):.4f}')

df = pd.DataFrame(all_results); df.to_csv(os.path.join(OUT_DIR, 'cwru_results.csv'), index=False)
print('\n=== CWRU Cross-RPM Summary ===')
for tgt in ['1730 RPM', '1750 RPM', '1772 RPM']:
    s = [r for r in all_results if r['target']==tgt and r['type']=='source'][0]
    a = [r for r in all_results if r['target']==tgt and r['type']=='adapt_20'][0]
    print('{}: FPR {:.3f} -> {:.3f}+/-{:.3f}  F1 {:.3f} -> {:.3f}'.format(
        tgt, s['fpr'], a['fpr'], a.get('fpr_std',0), s['f1'], a['f1']))
print('Done.')

"""Multi-seed validation: CNN + adaptive threshold, 5 seeds each."""
import os, sys, numpy as np, torch, torch.nn as nn, torch.nn.functional as F, pandas as pd
from torch.utils.data import DataLoader
import random
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, confusion_matrix, roc_auc_score

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.abspath(os.path.join(SCRIPT_DIR, '..')))
from sliding_window_dataset import SlidingWindowDataset

device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
METHODS_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, '..'))
OUT_DIR = os.path.join(METHODS_DIR, 'results_adaptive')
STRIDE = 15; CALIB = 20; K = 3; SEEDS = list(range(5))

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
        T = x.shape[1]; e = self.enc(x.transpose(1, 2)); o = self.final(self.dec(e)).transpose(1, 2)
        if o.shape[1] > T: o = o[:, :T, :]
        elif o.shape[1] < T: o = F.pad(o, (0, 0, 0, T-o.shape[1]))
        return o

def compute_metrics(y_true, y_pred, scores):
    cm = confusion_matrix(y_true, y_pred)
    return {
        'accuracy': accuracy_score(y_true, y_pred),
        'precision': precision_score(y_true, y_pred, zero_division=0),
        'recall': recall_score(y_true, y_pred, zero_division=0),
        'f1': f1_score(y_true, y_pred, zero_division=0),
        'auc': roc_auc_score(y_true, scores) if len(np.unique(y_true)) > 1 else 0.5,
        'fpr': float(cm[0,1]/max(1, cm[0].sum())),
        'fnr': float(cm[1,0]/max(1, cm[1].sum())),
    }

def train_model(Xh, yh, Xvh, yvh, ws, seed):
    random.seed(seed); np.random.seed(seed); torch.manual_seed(seed)
    tr = SlidingWindowDataset(Xh, yh, [(0, len(Xh))], ws, STRIDE)
    v = SlidingWindowDataset(Xvh, yvh, [(0, len(Xvh))], ws, STRIDE)
    m = CNN(Xh.shape[1]).to(device)
    tl = DataLoader(tr, 32, True); vl = DataLoader(v, 32, False)
    opt = torch.optim.Adam(m.parameters(), lr=0.001)
    sched = torch.optim.lr_scheduler.ReduceLROnPlateau(opt, patience=5, factor=0.5)
    bv, bs, pt = float('inf'), None, 0
    for ep in range(100):
        m.train()
        for Xb, _ in tl: Xb=Xb.to(device); opt.zero_grad(); loss=F.mse_loss(m(Xb),Xb); loss.backward(); opt.step()
        m.eval()
        ve = [F.mse_loss(m(Xb.to(device)), Xb.to(device), reduction='none').mean(dim=(1,2)).detach().cpu().numpy() for Xb, _ in vl]
        va = np.concatenate(ve).mean(); sched.step(va)
        if va < bv: bv = va; bs = {k: v.cpu().clone() for k, v in m.state_dict().items()}; pt = 0
        else: pt += 1
        if pt >= 10: break
    m.load_state_dict(bs)
    return m

@torch.no_grad()
def get_errors(model, loader):
    model.eval(); errs, lbls = [], []
    for Xb, yb in loader:
        r = model(Xb.to(device))
        errs.extend(F.mse_loss(r, Xb.to(device), reduction='none').mean(dim=(1,2)).detach().cpu().numpy())
        lbls.extend(yb.numpy())
    return np.array(errs), np.array(lbls)

exps = ['e1','e2','e3','e4','e5','g1to2','g1to3','g1to4','g2to1','g2to3','g2to4',
        'g3to1','g3to2','g3to4','g4to1','g4to2','g4to3']

all_results = []

for exp in exps:
    data = np.load(os.path.join(METHODS_DIR, 'dataset', 'processed', f'{exp}.npz'))
    ws = int(data['window_size'])
    Xh = data['X_train'][data['y_train']==0]; yh = data['y_train'][data['y_train']==0]
    Xvh = data['X_val'][data['y_val']==0]; yvh = data['y_val'][data['y_val']==0]
    Xt = data['X_test']; yt = data['y_test']; tb = data['test_boundaries']
    te_ds = SlidingWindowDataset(Xt, yt, tb, ws, STRIDE)
    te_loader = DataLoader(te_ds, 32, False)

    is_cross = exp.startswith('g')
    print(f'{exp}', end='', flush=True)

    for seed in SEEDS:
        model = train_model(Xh, yh, Xvh, yvh, ws, seed)
        te_errs, te_labels = get_errors(model, te_loader)
        y_true = (te_labels > 0).astype(int)

        # Source threshold
        v_ds = SlidingWindowDataset(Xvh, yvh, [(0, len(Xvh))], ws, STRIDE)
        v_errs, _ = get_errors(model, DataLoader(v_ds, 32, False))
        src_th = v_errs.mean() + K * v_errs.std()
        src_pred = (te_errs > src_th).astype(int)

        r = {'experiment': exp, 'seed': seed, 'type': 'source'}
        r.update(compute_metrics(y_true, src_pred, te_errs))
        all_results.append(r)

        # Adaptive threshold
        if is_cross:
            healthy_idx = np.where(te_labels == 0)[0]
            rng = np.random.RandomState(seed + 100)
            calib_idx = rng.choice(healthy_idx, size=min(CALIB, len(healthy_idx)), replace=False)
            calib_mse = te_errs[calib_idx]
            adapt_th = calib_mse.mean() + K * calib_mse.std()
            adapt_pred = (te_errs > adapt_th).astype(int)

            r2 = {'experiment': exp, 'seed': seed, 'type': 'adaptive'}
            r2.update(compute_metrics(y_true, adapt_pred, te_errs))
            all_results.append(r2)
        print('.', end='', flush=True)
    print(' done')

df = pd.DataFrame(all_results)
df.to_csv(os.path.join(OUT_DIR, 'multi_seed_results.csv'), index=False)

print('\n=== Multi-Seed Summary (5 seeds, mean±std) ===')
for typ in ['source', 'adaptive']:
    sub = df[df['type']==typ]
    if len(sub) == 0: continue
    cross = sub[sub['experiment'].str.startswith('g')]
    same = sub[sub['experiment'].str.startswith('e')]
    if len(same):
        print(f'{typ:>10s} threshold - Same: f1={same["f1"].mean():.4f}±{same["f1"].std():.4f}  fpr={same["fpr"].mean():.4f}±{same["fpr"].std():.4f}')
    if len(cross):
        print(f'{typ:>10s} threshold - Cross: f1={cross["f1"].mean():.4f}±{cross["f1"].std():.4f}  fpr={cross["fpr"].mean():.4f}±{cross["fpr"].std():.4f}')

print('\nDone.')

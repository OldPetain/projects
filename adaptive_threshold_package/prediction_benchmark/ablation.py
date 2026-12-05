"""Ablation study: window size, stride, channels. e1 only, ~15 experiments."""
import os, sys, numpy as np, torch, torch.nn as nn, torch.nn.functional as F, pandas as pd
from torch.utils.data import DataLoader
from sklearn.metrics import accuracy_score, f1_score, confusion_matrix

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.abspath(os.path.join(SCRIPT_DIR, '..')))
from sliding_window_dataset import SlidingWindowDataset

device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
OUT_DIR = os.path.join(os.path.abspath(os.path.join(SCRIPT_DIR, '..')), 'results_adaptive')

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


def train_and_eval(Xh, yh, Xvh, yvh, Xt_cont, yt_cont, t_bounds, ws, stride, channels):
    tr = SlidingWindowDataset(Xh, yh, [(0, len(Xh))], ws, stride)
    v = SlidingWindowDataset(Xvh, yvh, [(0, len(Xvh))], ws, stride)
    te = SlidingWindowDataset(Xt_cont, yt_cont, t_bounds, ws, stride)
    m = CNN(Xh.shape[1], channels).to(device)
    tl = DataLoader(tr, 32, True); vl = DataLoader(v, 32, False)
    opt = torch.optim.Adam(m.parameters(), lr=0.001)
    sched = torch.optim.lr_scheduler.ReduceLROnPlateau(opt, patience=5, factor=0.5)
    bv, bs, pt = float('inf'), None, 0
    for ep in range(100):
        m.train()
        for Xb, _ in tl: Xb = Xb.to(device); opt.zero_grad(); loss = F.mse_loss(m(Xb), Xb); loss.backward(); opt.step()
        m.eval()
        ve = [F.mse_loss(m(Xb.to(device)), Xb.to(device), reduction='none').mean(dim=(1,2)).detach().cpu().numpy() for Xb, _ in vl]
        va = np.concatenate(ve).mean(); sched.step(va)
        if va < bv: bv = va; bs = {k: v.cpu().clone() for k, v in m.state_dict().items()}; pt = 0
        else: pt += 1
        if pt >= 10: break
    m.load_state_dict(bs)
    # Eval
    v_errs = np.concatenate([F.mse_loss(m(Xb.to(device)), Xb.to(device), reduction='none').mean(dim=(1,2)).detach().cpu().numpy() for Xb, _ in vl])
    th = v_errs.mean() + 3*v_errs.std()
    te_errs, te_lbls = [], []
    for Xb, yb in DataLoader(te, 32, False):
        r = m(Xb.to(device))
        te_errs.extend(F.mse_loss(r, Xb.to(device), reduction='none').mean(dim=(1,2)).detach().cpu().numpy())
        te_lbls.extend(yb.numpy())
    yt = (np.array(te_lbls) > 0).astype(int); yp = (np.array(te_errs) > th).astype(int)
    cm = confusion_matrix(yt, yp)
    return {'acc': accuracy_score(yt, yp), 'f1': f1_score(yt, yp, zero_division=0),
            'fpr': cm[0,1]/max(1, cm[0].sum())}

data = np.load(os.path.join(SCRIPT_DIR, '..', 'dataset', 'processed', 'e1.npz'))
Xh = data['X_train'][data['y_train']==0]; yh = data['y_train'][data['y_train']==0]
Xvh = data['X_val'][data['y_val']==0]; yvh = data['y_val'][data['y_val']==0]
Xt = data['X_test']; yt = data['y_test']; tb = data['test_boundaries']

results = []

for ws in [256, 512, 1024, 2048]:
    r = train_and_eval(Xh, yh, Xvh, yvh, Xt, yt, tb, ws, 15, (64, 32, 16))
    r.update({'param': 'window_size', 'value': ws})
    results.append(r)
    print(f'window={ws}: f1={r["f1"]:.4f} fpr={r["fpr"]:.4f}')

for st in [5, 15, 30, 50]:
    r = train_and_eval(Xh, yh, Xvh, yvh, Xt, yt, tb, 1024, st, (64, 32, 16))
    r.update({'param': 'stride', 'value': st})
    results.append(r)
    print(f'stride={st}: f1={r["f1"]:.4f} fpr={r["fpr"]:.4f}')

for ch_name, ch_val in [('S', (32,16,8)), ('M', (64,32,16)), ('L', (128,64,32))]:
    r = train_and_eval(Xh, yh, Xvh, yvh, Xt, yt, tb, 1024, 15, ch_val)
    r.update({'param': 'channels', 'value': ch_name})
    results.append(r)
    print(f'channels={ch_name}: f1={r["f1"]:.4f} fpr={r["fpr"]:.4f}')

df = pd.DataFrame(results)
df.to_csv(os.path.join(OUT_DIR, 'ablation_study.csv'), index=False)
print()
print('=== Ablation Study (e1) ===')
for p in ['window_size', 'stride', 'channels']:
    print(f'--- {p} ---')
    print(df[df['param']==p][['value', 'f1', 'fpr']].to_string(index=False))
print('\nDone.')

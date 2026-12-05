"""Paper 1 (Scientific Data) supplementary experiments.
1. Multi-condition joint training
2. Calibration strategy comparison
"""
import os, sys, numpy as np, torch, torch.nn as nn, torch.nn.functional as F, pandas as pd
from torch.utils.data import DataLoader
from sklearn.metrics import f1_score, confusion_matrix

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.abspath(os.path.join(SCRIPT_DIR, '..')))
from sliding_window_dataset import SlidingWindowDataset

device = torch.device('cuda')
M = os.path.abspath(os.path.join(SCRIPT_DIR, '..'))
OUT = os.path.join(M, 'results_adaptive')
STRIDE = 15; WS = 1024; K = 3

class CNN(nn.Module):
    def __init__(self, nf, ch=(64, 32, 16), k=7):
        super().__init__()
        ly = []; ic = nf
        for c in ch:
            ly.extend([nn.Conv1d(ic, c, k, padding=k//2), nn.BatchNorm1d(c), nn.ReLU(), nn.MaxPool1d(2)])
            ic = c
        self.enc = nn.Sequential(*ly)
        dec = []; rev = list(reversed(ch))
        for i, c in enumerate(rev[:-1]):
            nx = rev[i+1] if i+1 < len(rev) else rev[-1]
            dec.extend([nn.ConvTranspose1d(c, nx, k, 2, k//2, 1), nn.BatchNorm1d(nx), nn.ReLU()])
        self.dec = nn.Sequential(*dec)
        self.final = nn.Conv1d(ch[0], nf, k, padding=k//2)
    def forward(self, x):
        T = x.shape[1]; o = self.final(self.dec(self.enc(x.transpose(1, 2)))).transpose(1, 2)
        if o.shape[1] > T: o = o[:, :T, :]
        elif o.shape[1] < T: o = F.pad(o, (0, 0, 0, T-o.shape[1]))
        return o

exps = ['e1','e2','e3','e4','g1to2','g1to3','g1to4','g2to1','g2to3','g2to4',
        'g3to1','g3to2','g3to4','g4to1','g4to2','g4to3']  # skip e5 (31 ch)

# ===== Exp 1: Multi-condition joint training =====
print('=== Exp1: Multi-Condition Joint Training ===')
all_X, all_y = [], []
for exp in exps:
    d = np.load(os.path.join(M, 'dataset', 'processed', f'{exp}.npz'))
    mask = d['y_train'] == 0
    all_X.append(d['X_train'][mask]); all_y.append(d['y_train'][mask])
X_joint = np.concatenate(all_X); y_joint = np.concatenate(all_y)
sp = int(len(X_joint) * 0.8)
tr_j = SlidingWindowDataset(X_joint[:sp], y_joint[:sp], [(0, sp)], WS, STRIDE)
v_j = SlidingWindowDataset(X_joint[sp:], y_joint[sp:], [(0, len(X_joint)-sp)], WS, STRIDE)
print('Joint train: {}w val: {}w'.format(len(tr_j), len(v_j)))

model_j = CNN(X_joint.shape[1]).to(device)
tl_j = DataLoader(tr_j, 32, True); vl_j = DataLoader(v_j, 32, False)
opt = torch.optim.Adam(model_j.parameters(), lr=0.001)
sched = torch.optim.lr_scheduler.ReduceLROnPlateau(opt, patience=5, factor=0.5)
bv, bs, pt = float('inf'), None, 0
for ep in range(100):
    model_j.train()
    for Xb, _ in tl_j: Xb = Xb.to(device); opt.zero_grad(); loss = F.mse_loss(model_j(Xb), Xb); loss.backward(); opt.step()
    model_j.eval()
    ve = [F.mse_loss(model_j(Xb.to(device)), Xb.to(device), reduction='none').mean(dim=(1,2)).detach().cpu().numpy() for Xb, _ in vl_j]
    va = np.concatenate(ve).mean(); sched.step(va)
    if va < bv: bv = va; bs = {k: v.cpu().clone() for k, v in model_j.state_dict().items()}; pt = 0
    else: pt += 1
    if pt >= 10: break
    if ep % 30 == 0: print('  Ep {}: val_mse={:.6f}'.format(ep, va))
model_j.load_state_dict(bs)

joint_results = []
for exp in exps:
    d = np.load(os.path.join(M, 'dataset', 'processed', f'{exp}.npz'))
    ws = int(d['window_size'])
    vh = d['X_val'][d['y_val']==0]
    yvh = d['y_val'][d['y_val']==0]
    v_joint = SlidingWindowDataset(vh, yvh, [(0, len(vh))], ws, STRIDE)
    te = SlidingWindowDataset(d['X_test'], d['y_test'], d['test_boundaries'], ws, STRIDE)

    model_j.eval(); v_errs = []
    for Xb, _ in DataLoader(v_joint, 32, False):
        r = model_j(Xb.to(device)); v_errs.extend(F.mse_loss(r, Xb.to(device), reduction='none').mean(dim=(1,2)).detach().cpu().numpy())
    v_errs = np.array(v_errs); th = v_errs.mean() + K * v_errs.std()

    model_j.eval(); te_errs, te_lbls = [], []
    for Xb, yb in DataLoader(te, 32, False):
        r = model_j(Xb.to(device)); te_errs.extend(F.mse_loss(r, Xb.to(device), reduction='none').mean(dim=(1,2)).detach().cpu().numpy()); te_lbls.extend(yb.numpy())
    yt = (np.array(te_lbls) > 0).astype(int); yp = (np.array(te_errs) > th).astype(int)
    cm = confusion_matrix(yt, yp)
    is_cross = exp.startswith('g')
    joint_results.append({'experiment': exp, 'type': 'cross' if is_cross else 'same',
        'fpr': float(cm[0,1]/max(1, cm[0].sum())), 'f1': f1_score(yt, yp, zero_division=0)})
    print('  Joint->{}: FPR={:.4f} F1={:.4f}'.format(exp, joint_results[-1]['fpr'], joint_results[-1]['f1']))

jdf = pd.DataFrame(joint_results)
jdf.to_csv(os.path.join(OUT, 'joint_training.csv'), index=False)
e_j = jdf[jdf['type']=='same']; g_j = jdf[jdf['type']=='cross']
print('Joint same: FPR={:.4f} F1={:.4f}'.format(e_j['fpr'].mean(), e_j['f1'].mean()))
print('Joint cross: FPR={:.4f} F1={:.4f}'.format(g_j['fpr'].mean(), g_j['f1'].mean()))

# ===== Exp 2: Calibration strategies on g1to2 =====
print('\n=== Exp2: Calibration Strategies (g1to2) ===')
exp = 'g1to2'
d = np.load(os.path.join(M, 'dataset', 'processed', f'{exp}.npz'))
ws = int(d['window_size'])
Xh = d['X_train'][d['y_train']==0]; Xvh = d['X_val'][d['y_val']==0]
tr = SlidingWindowDataset(Xh, d['y_train'][d['y_train']==0], [(0, len(Xh))], ws, STRIDE)
v = SlidingWindowDataset(Xvh, d['y_val'][d['y_val']==0], [(0, len(Xvh))], ws, STRIDE)
te = SlidingWindowDataset(d['X_test'], d['y_test'], d['test_boundaries'], ws, STRIDE)

m = CNN(d['X_train'].shape[1]).to(device)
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

m.eval(); te_errs, te_lbls = [], []
for Xb, yb in DataLoader(te, 32, False):
    r = m(Xb.to(device)); te_errs.extend(F.mse_loss(r, Xb.to(device), reduction='none').mean(dim=(1,2)).detach().cpu().numpy()); te_lbls.extend(yb.numpy())
te_errs = np.array(te_errs); y_true = (np.array(te_lbls) > 0).astype(int)
hi = np.where(np.array(te_lbls) == 0)[0]

calib_results = []
for seed in range(5):
    rng = np.random.RandomState(seed); ci = rng.choice(hi, 20, replace=False); cm = te_errs[ci]
    th1 = cm.mean() + K * cm.std()
    th2 = np.percentile(cm, 99)
    th3 = cm.max()
    for name, th in [('3sigma', th1), ('percentile99', th2), ('max_healthy', th3)]:
        yp = (te_errs > th).astype(int); cmat = confusion_matrix(y_true, yp)
        calib_results.append({'strategy': name, 'seed': seed,
            'fpr': float(cmat[0,1]/max(1, cmat[0].sum())),
            'f1': f1_score(y_true, yp, zero_division=0)})

cdf = pd.DataFrame(calib_results)
cdf.to_csv(os.path.join(OUT, 'calibration_strategies.csv'), index=False)
for s in ['3sigma', 'percentile99', 'max_healthy']:
    sub = cdf[cdf['strategy']==s]
    print('{}: FPR={:.4f}+/-{:.4f} F1={:.4f}'.format(s, sub['fpr'].mean(), sub['fpr'].std(), sub['f1'].mean()))

print('\nDone. Files: joint_training.csv, calibration_strategies.csv')

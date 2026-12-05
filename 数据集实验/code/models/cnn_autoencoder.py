"""CNN 1D Autoencoder for anomaly detection via reconstruction error.
Train on healthy data only. Anomaly = reconstruction MSE exceeds threshold.
"""
import os; os.environ["KMP_DUPLICATE_LIB_OK"] = "TRUE"
import os, sys, time, json, numpy as np, torch, torch.nn as nn, torch.nn.functional as F
from torch.utils.data import DataLoader
from sklearn.metrics import (accuracy_score, precision_score, recall_score, f1_score,
                             roc_auc_score, confusion_matrix)
from tqdm import tqdm
import warnings; warnings.filterwarnings('ignore')
device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.abspath(os.path.join(SCRIPT_DIR, '..')))
from sliding_window_dataset import SlidingWindowDataset

STRIDE = int(os.environ.get('STRIDE', '15'))
DATA_PATH = os.environ.get('DATA_PATH', os.path.join(SCRIPT_DIR, '..', 'dataset', 'processed', 'e1.npz'))
DATA_PATH = os.path.abspath(DATA_PATH)
data = np.load(DATA_PATH)
WINDOW_SIZE = int(data['window_size']); n_features = data['X_train'].shape[1]

Xtr, ytr = data['X_train'], data['y_train']
Xv, yv = data['X_val'], data['y_val']
Xt, yt = data['X_test'], data['y_test']
tb, vb, test_b = data['train_boundaries'], data['val_boundaries'], data['test_boundaries']

# ---- CNN Autoencoder ----
class CNNAutoEncoder(nn.Module):
    def __init__(self, n_features, channels=(64, 32, 16), kernel=7):
        super().__init__()
        # Encoder: (B, T, C) -> permute -> (B, C, T) -> Conv1d
        layers = []
        in_ch = n_features
        for ch in channels:
            layers.extend([nn.Conv1d(in_ch, ch, kernel, padding=kernel//2),
                           nn.BatchNorm1d(ch), nn.ReLU(),
                           nn.MaxPool1d(2)])
            in_ch = ch
        self.encoder = nn.Sequential(*layers)

        # Decoder
        dec_layers = []
        rev = list(reversed(channels))
        for i, ch in enumerate(rev[:-1]):
            dec_layers.extend([nn.ConvTranspose1d(ch, rev[i+1] if i+1 < len(rev) else rev[-1],
                                                   kernel, stride=2, padding=kernel//2, output_padding=1),
                               nn.BatchNorm1d(rev[i+1] if i+1 < len(rev) else rev[-1]), nn.ReLU()])
        self.decoder = nn.Sequential(*dec_layers)
        self.final = nn.Conv1d(channels[0], n_features, kernel, padding=kernel//2)

    def forward(self, x):
        T = x.shape[1]
        enc = self.encoder(x.transpose(1, 2))  # (B, C, T//2^k)
        dec = self.decoder(enc)
        # Trim/pad to match original T
        out = self.final(dec).transpose(1, 2)  # (B, T', C)
        if out.shape[1] > T: out = out[:, :T, :]
        elif out.shape[1] < T: out = F.pad(out, (0, 0, 0, T - out.shape[1]))
        return out


# ---- Shared pipeline (same as lstm_autoencoder) ----
Xtr_h = Xtr[ytr == 0]; ytr_h = ytr[ytr == 0]
Xv_h = Xv[yv == 0]; yv_h = yv[yv == 0]
tr_bh = [(0, len(Xtr_h))]; v_bh = [(0, len(Xv_h))]
train_ds = SlidingWindowDataset(Xtr_h, ytr_h, tr_bh, WINDOW_SIZE, STRIDE)
val_ds = SlidingWindowDataset(Xv_h, yv_h, v_bh, WINDOW_SIZE, STRIDE)
test_ds = SlidingWindowDataset(Xt, yt, test_b, WINDOW_SIZE, STRIDE)
print(f'Train (healthy): {len(train_ds)}, Val: {len(val_ds)}, Test: {len(test_ds)}')

MODEL_NAME = 'CNN_Autoencoder'
METHODS_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, '..'))
OUTPUT_DIR = os.environ.get('OUTPUT_DIR', os.path.join(METHODS_DIR, 'results_prediction', MODEL_NAME))
EXP = os.environ.get('EXPERIMENT_NAME', 'e1')
RF = os.path.join(OUTPUT_DIR, f'{EXP}.csv'); PCF = os.path.join(OUTPUT_DIR, f'{EXP}_per_class.csv')
TF = os.path.join(OUTPUT_DIR, f'{EXP}_threshold.json')
if os.path.exists(RF) and os.path.exists(PCF) and os.environ.get('FORCE_RUN', '0') != '1':
    import pandas as pd; df = pd.read_csv(RF)
    print(f'{MODEL_NAME} done. acc={df["accuracy"][0]:.4f}'); sys.exit(0)
os.makedirs(OUTPUT_DIR, exist_ok=True)
CKPT = os.path.join(OUTPUT_DIR, f'{EXP}_checkpoint.pt')

@torch.no_grad()
def compute_mse(model, loader):
    model.eval(); errs = []
    for X_b, _ in loader:
        X_b = X_b.to(device)
        recon = model(X_b)
        errs.extend(F.mse_loss(recon, X_b, reduction='none').mean(dim=(1,2)).cpu().numpy())
    return np.array(errs)

model = CNNAutoEncoder(n_features).to(device)
print(f'{MODEL_NAME} params: {sum(p.numel() for p in model.parameters()):,}')

tl = DataLoader(train_ds, 32, True); vl = DataLoader(val_ds, 32, False); tstl = DataLoader(test_ds, 32, False)
opt = torch.optim.Adam(model.parameters(), lr=0.001)
sched = torch.optim.lr_scheduler.ReduceLROnPlateau(opt, patience=5, factor=0.5)
best_val, best_st, pat = float('inf'), None, 0; st = time.time()

for ep in tqdm(range(100), desc='CNN_AE', unit='ep'):
    model.train(); tr_loss = 0
    for X_b, _ in tl:
        X_b = X_b.to(device); opt.zero_grad()
        loss = F.mse_loss(model(X_b), X_b); loss.backward(); opt.step()
        tr_loss += loss.item() * X_b.size(0)
    tr_loss /= len(train_ds)
    v_errs = compute_mse(model, vl); v_loss = v_errs.mean()
    sched.step(v_loss)
    if v_loss < best_val: best_val = v_loss; best_st = {k: v.cpu().clone() for k, v in model.state_dict().items()}; pat = 0
    else: pat += 1
    tqdm.write(f'  Epoch {ep:3d}: train_loss={tr_loss:.6f}, val_mse={v_loss:.6f}')
    if ep % 5 == 0: torch.save({'epoch':ep, 'model_state':model.state_dict(), 'best_state':best_st}, CKPT)
    if pat >= 10: print(f'  Early stopping at epoch {ep}'); break

model.load_state_dict(best_st)
v_errs = compute_mse(model, vl)
th = v_errs.mean() + 3 * v_errs.std()
print(f'\nVal MSE: mean={v_errs.mean():.6f}, th={th:.6f}')

t_errs = compute_mse(model, tstl)
y_true = (np.array([test_ds[i][1].item() for i in range(len(test_ds))]) > 0).astype(int)
y_pred = (t_errs > th).astype(int)

acc = accuracy_score(y_true, y_pred); prec = precision_score(y_true, y_pred, zero_division=0)
rec = recall_score(y_true, y_pred, zero_division=0); f1 = f1_score(y_true, y_pred, zero_division=0)
try: auc = roc_auc_score(y_true, t_errs)
except: auc = 0.0
cm = confusion_matrix(y_true, y_pred)
fpr = cm[0,1]/cm[0].sum() if cm[0].sum()>0 else 0; fnr = cm[1,0]/cm[1].sum() if cm[1].sum()>0 else 0
dur = time.time() - st
print(f'\n{MODEL_NAME} Results: acc={acc:.4f} prec={prec:.4f} rec={rec:.4f} f1={f1:.4f} auc={auc:.4f} fpr={fpr:.4f} fnr={fnr:.4f} ({dur:.0f}s)')

cn = ['healthy','fault']; pc_acc = [float((y_pred[y_true==i]==i).mean()) if (y_true==i).any() else 0 for i in range(2)]
pc_prec = precision_score(y_true, y_pred, average=None, zero_division=0)
pc_rec = recall_score(y_true, y_pred, average=None, zero_division=0)
pc_f1 = f1_score(y_true, y_pred, average=None, zero_division=0)
pc_sup = np.bincount(y_true, minlength=2)
import pandas as pd
pd.DataFrame([{'model':MODEL_NAME,'accuracy':acc,'precision':prec,'recall':rec,'f1':f1,'auc':auc,'fpr':fpr,'fnr':fnr,'threshold':th,'duration':dur}]).to_csv(RF, index=False)
pd.DataFrame([{'model':MODEL_NAME,'class_id':i,'class_name':cn[i],'accuracy':pc_acc[i],'precision':pc_prec[i],'recall':pc_rec[i],'f1':pc_f1[i],'support':int(pc_sup[i])} for i in range(2)]).to_csv(PCF, index=False)
json.dump({'threshold':float(th),'val_mse_mean':float(v_errs.mean()),'val_mse_std':float(v_errs.std())}, open(TF,'w'), indent=2)
if os.path.exists(CKPT): os.remove(CKPT)
print(f'Saved to {RF}')

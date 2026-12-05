"""Transformer Autoencoder for anomaly detection via reconstruction error.
Train on healthy data only. Anomaly = reconstruction MSE exceeds threshold.
"""
import os; os.environ["KMP_DUPLICATE_LIB_OK"] = "TRUE"
import os, sys, time, json, math, numpy as np, torch, torch.nn as nn, torch.nn.functional as F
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

# ---- Transformer Autoencoder ----
class PositionalEncoding(nn.Module):
    def __init__(self, d_model, max_len=1024, dropout=0.1):
        super().__init__(); self.dropout = nn.Dropout(dropout)
        pe = torch.zeros(max_len, d_model)
        pos = torch.arange(0, max_len).unsqueeze(1).float()
        div = torch.exp(torch.arange(0, d_model, 2).float() * (-math.log(10000.0)/d_model))
        pe[:,0::2] = torch.sin(pos*div); pe[:,1::2] = torch.cos(pos*div)
        self.register_buffer('pe', pe.unsqueeze(0))
    def forward(self, x): return self.dropout(x + self.pe[:,:x.size(1),:])

class TransformerAutoEncoder(nn.Module):
    def __init__(self, n_features, d_model=64, n_heads=4, n_layers=2, latent=16, dropout=0.1):
        super().__init__()
        self.input_proj = nn.Linear(n_features, d_model)
        self.pos_enc = PositionalEncoding(d_model, dropout=dropout)
        enc_layer = nn.TransformerEncoderLayer(d_model, n_heads, d_model*2, dropout, batch_first=True, activation='gelu')
        self.encoder = nn.TransformerEncoder(enc_layer, n_layers)
        self.compress = nn.Sequential(nn.AdaptiveAvgPool1d(1), nn.Flatten(), nn.Linear(d_model, latent))
        self.expand = nn.Sequential(nn.Linear(latent, d_model), nn.Unflatten(1, (1, d_model)))
        dec_layer = nn.TransformerEncoderLayer(d_model, n_heads, d_model*2, dropout, batch_first=True, activation='gelu')
        self.decoder = nn.TransformerEncoder(dec_layer, n_layers)
        self.output_proj = nn.Linear(d_model, n_features)

    def forward(self, x):
        B, T, C = x.shape
        x = self.input_proj(x); x = self.pos_enc(x)
        x = self.encoder(x)
        latent = self.compress(x.transpose(1,2))
        x = self.expand(latent).expand(-1, T, -1)
        x = self.decoder(x)
        return self.output_proj(x)

# ---- Pipeline ----
Xtr_h = Xtr[ytr == 0]; ytr_h = ytr[ytr == 0]
Xv_h = Xv[yv == 0]; yv_h = yv[yv == 0]
tr_bh = [(0, len(Xtr_h))]; v_bh = [(0, len(Xv_h))]
train_ds = SlidingWindowDataset(Xtr_h, ytr_h, tr_bh, WINDOW_SIZE, STRIDE)
val_ds = SlidingWindowDataset(Xv_h, yv_h, v_bh, WINDOW_SIZE, STRIDE)
test_ds = SlidingWindowDataset(Xt, yt, test_b, WINDOW_SIZE, STRIDE)
print(f'Train (healthy): {len(train_ds)}, Val: {len(val_ds)}, Test: {len(test_ds)}')

MODEL_NAME = 'Transformer_Autoencoder'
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
        X_b = X_b.to(device); recon = model(X_b)
        errs.extend(F.mse_loss(recon, X_b, reduction='none').mean(dim=(1,2)).cpu().numpy())
    return np.array(errs)

model = TransformerAutoEncoder(n_features).to(device)
print(f'{MODEL_NAME} params: {sum(p.numel() for p in model.parameters()):,}')

tl = DataLoader(train_ds, 32, True); vl = DataLoader(val_ds, 32, False); tstl = DataLoader(test_ds, 32, False)
opt = torch.optim.Adam(model.parameters(), lr=0.001)
sched = torch.optim.lr_scheduler.ReduceLROnPlateau(opt, patience=5, factor=0.5)
best_val, best_st, pat = float('inf'), None, 0; st = time.time()

for ep in tqdm(range(100), desc='TF_AE', unit='ep'):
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
v_errs = compute_mse(model, vl); th = v_errs.mean() + 3 * v_errs.std()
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

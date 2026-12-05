"""LSTM Autoencoder for anomaly detection via reconstruction error.
Train on healthy data only. Anomaly = reconstruction MSE exceeds threshold.
Usage: python lstm_autoencoder.py
Env vars: DATA_PATH, OUTPUT_DIR, EXPERIMENT_NAME, STRIDE, FORCE_RUN
"""
import os; os.environ["KMP_DUPLICATE_LIB_OK"] = "TRUE"

import os, sys, time, json, numpy as np, torch, torch.nn as nn
from torch.utils.data import DataLoader
from sklearn.metrics import (accuracy_score, precision_score, recall_score, f1_score,
                             roc_auc_score, confusion_matrix)
from tqdm import tqdm
import warnings
warnings.filterwarnings('ignore')

device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
print(f'Device: {device}')

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
METHODS_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, '..'))
sys.path.insert(0, METHODS_DIR)
from sliding_window_dataset import SlidingWindowDataset

STRIDE = int(os.environ.get('STRIDE', '15'))

DATA_PATH = os.environ.get(
    'DATA_PATH',
    os.path.join(METHODS_DIR, 'dataset', 'processed', 'e1.npz'),
)
DATA_PATH = os.path.abspath(DATA_PATH)
print(f'Using DATA_PATH: {DATA_PATH}')

data = np.load(DATA_PATH)
WINDOW_SIZE = int(data['window_size'])

# ---- Data: healthy (label=0) for train/val, all for test ----
X_all_train = data['X_train']
y_all_train = data['y_train']
train_bounds = data['train_boundaries']
X_val_all = data['X_val']
y_val_all = data['y_val']
val_bounds = data['val_boundaries']
X_test = data['X_test']
y_test = data['y_test']
test_bounds = data['test_boundaries']
label_names = data['label_names']

n_features = X_all_train.shape[1]
nb_classes_orig = len(np.unique(y_all_train))

# Filter healthy-only for training and validation
healthy_mask_train = y_all_train == 0
X_train_healthy = X_all_train[healthy_mask_train]
y_train_healthy = y_all_train[healthy_mask_train]

healthy_mask_val = y_val_all == 0
X_val_healthy = X_val_all[healthy_mask_val]
y_val_healthy = y_val_all[healthy_mask_val]

# Healthy data is all from the same file (label=0), single contiguous block
train_boundaries_h = [(0, len(X_train_healthy))]
val_boundaries_h = [(0, len(X_val_healthy))]

# Build datasets
train_ds = SlidingWindowDataset(X_train_healthy, y_train_healthy, train_boundaries_h,
                                window_size=WINDOW_SIZE, stride=STRIDE)
val_ds = SlidingWindowDataset(X_val_healthy, y_val_healthy, val_boundaries_h,
                              window_size=WINDOW_SIZE, stride=STRIDE)
test_ds = SlidingWindowDataset(X_test, y_test, test_bounds,
                               window_size=WINDOW_SIZE, stride=STRIDE)

print(f'Train (healthy): {len(train_ds)}, Val (healthy): {len(val_ds)}, Test (all): {len(test_ds)}, Features: {n_features}')

# ---- Model ----
class LSTMAutoEncoder(nn.Module):
    def __init__(self, n_features, hidden=128, latent=32, num_layers=2, dropout=0.2):
        super().__init__()
        self.encoder = nn.LSTM(n_features, hidden, num_layers, batch_first=True,
                               bidirectional=True, dropout=dropout)
        self.enc_fc = nn.Linear(hidden * 2, latent)
        self.dec_fc = nn.Linear(latent, hidden)
        self.decoder = nn.LSTM(hidden, n_features, num_layers, batch_first=True, dropout=dropout)

    def forward(self, x):
        # Encode: (B, T, C) -> latent
        enc_out, _ = self.encoder(x)       # (B, T, 2H)
        enc_out = enc_out[:, -1, :]         # take last timestep
        latent = self.enc_fc(enc_out)       # (B, latent)

        # Decode: latent -> (B, T, C)
        T = x.shape[1]
        dec_in = self.dec_fc(latent).unsqueeze(1).repeat(1, T, 1)  # (B, T, H)
        dec_out, _ = self.decoder(dec_in)   # (B, T, C)
        return dec_out


def make_loader(ds, batch_size=32, shuffle=True):
    return DataLoader(ds, batch_size=batch_size, shuffle=shuffle)


@torch.no_grad()
def compute_mse(model, loader):
    model.eval()
    all_errors = []
    for X_b, _ in loader:
        X_b = X_b.to(device)
        recon = model(X_b)
        mse = F.mse_loss(recon, X_b, reduction='none').mean(dim=(1, 2))  # per-sample MSE
        all_errors.extend(mse.cpu().numpy())
    return np.array(all_errors)


# ---- Output config ----
OUTPUT_DIR = os.environ.get('OUTPUT_DIR', os.path.join(METHODS_DIR, 'results_prediction', 'LSTM_Autoencoder'))
EXPERIMENT_NAME = os.environ.get('EXPERIMENT_NAME', 'e1')
RESULT_FILE = os.path.join(OUTPUT_DIR, f'{EXPERIMENT_NAME}.csv')
PER_CLASS_RESULT_FILE = os.path.join(OUTPUT_DIR, f'{EXPERIMENT_NAME}_per_class.csv')
THRESHOLD_FILE = os.path.join(OUTPUT_DIR, f'{EXPERIMENT_NAME}_threshold.json')
FORCE_RUN = os.environ.get('FORCE_RUN', '0') == '1'

if os.path.exists(RESULT_FILE) and os.path.exists(PER_CLASS_RESULT_FILE) and not FORCE_RUN:
    import pandas as pd
    df = pd.read_csv(RESULT_FILE)
    print(f'LSTM_Autoencoder already completed. acc={df["accuracy"][0]:.4f}')
    sys.exit(0)

os.makedirs(OUTPUT_DIR, exist_ok=True)
CKPT_PATH = os.path.join(OUTPUT_DIR, f'{EXPERIMENT_NAME}_checkpoint.pt')

# ---- Train ----
EPOCHS = 100
BATCH = 32

model = LSTMAutoEncoder(n_features).to(device)
print(f'LSTM Autoencoder params: {sum(p.numel() for p in model.parameters()):,}')

train_loader = make_loader(train_ds, BATCH, True)
val_loader = make_loader(val_ds, BATCH, False)
test_loader = make_loader(test_ds, BATCH, False)

criterion = nn.MSELoss()
optimizer = torch.optim.Adam(model.parameters(), lr=0.001)
scheduler = torch.optim.lr_scheduler.ReduceLROnPlateau(optimizer, patience=5, factor=0.5)

best_val_loss = float('inf')
best_state = None
patience = 0
start_time = time.time()

import torch.nn.functional as F

for epoch in tqdm(range(EPOCHS), desc='LSTM_AE', unit='ep'):
    model.train()
    train_loss = 0.0
    for X_b, _ in train_loader:
        X_b = X_b.to(device)
        optimizer.zero_grad()
        recon = model(X_b)
        loss = criterion(recon, X_b)
        loss.backward()
        optimizer.step()
        train_loss += loss.item() * X_b.size(0)
    train_loss /= len(train_ds)

    val_errors = compute_mse(model, val_loader)
    val_loss = val_errors.mean()
    scheduler.step(val_loss)

    if val_loss < best_val_loss:
        best_val_loss = val_loss
        best_state = {k: v.cpu().clone() for k, v in model.state_dict().items()}
        patience = 0
    else:
        patience += 1

    tqdm.write(f'  Epoch {epoch:3d}: train_loss={train_loss:.6f}, val_mse={val_loss:.6f}')
    if epoch % 5 == 0:
        torch.save({'epoch': epoch, 'model_state': model.state_dict(),
                    'optimizer_state': optimizer.state_dict(), 'best_val_loss': best_val_loss,
                    'best_state': best_state}, CKPT_PATH)
    if patience >= 10:
        tqdm.write(f'  Early stopping at epoch {epoch}')
        break

model.load_state_dict(best_state)

# ---- Threshold from validation ----
val_errors = compute_mse(model, val_loader)
threshold = val_errors.mean() + 3 * val_errors.std()
print(f'\nVal MSE: mean={val_errors.mean():.6f}, std={val_errors.std():.6f}, threshold={threshold:.6f}')

# ---- Test evaluation ----
test_errors = compute_mse(model, test_loader)
test_labels = np.array([test_ds[i][1].item() for i in range(len(test_ds))])
# Binarize: healthy(label=0) -> 0, fault(label=1,2) -> 1
y_true = (test_labels > 0).astype(int)
y_pred = (test_errors > threshold).astype(int)

acc = accuracy_score(y_true, y_pred)
prec = precision_score(y_true, y_pred, zero_division=0)
rec = recall_score(y_true, y_pred, zero_division=0)
f1 = f1_score(y_true, y_pred, zero_division=0)
try:
    auc = roc_auc_score(y_true, test_errors)
except:
    auc = 0.0
cm = confusion_matrix(y_true, y_pred)
fpr = cm[0, 1] / cm[0].sum() if cm[0].sum() > 0 else 0.0  # false positive rate
fnr = cm[1, 0] / cm[1].sum() if cm[1].sum() > 0 else 0.0  # false negative rate
duration = time.time() - start_time

# Per-class (binary: healthy / fault)
class_names = ['healthy', 'fault']
per_class_acc = []
for i in range(2):
    mask = y_true == i
    per_class_acc.append(float((y_pred[mask] == i).mean()) if mask.any() else 0.0)
per_class_prec = precision_score(y_true, y_pred, average=None, zero_division=0)
per_class_rec = recall_score(y_true, y_pred, average=None, zero_division=0)
per_class_f1 = f1_score(y_true, y_pred, average=None, zero_division=0)
per_class_sup = np.bincount(y_true, minlength=2)

print(f'\nLSTM Autoencoder Results:')
print(f'  Accuracy: {acc:.4f}  Precision: {prec:.4f}  Recall: {rec:.4f}  F1: {f1:.4f}  AUC: {auc:.4f}')
print(f'  FPR(误报): {fpr:.4f}  FNR(漏报): {fnr:.4f}  Threshold: {threshold:.6f}')
print(f'  Duration: {duration:.1f}s')
print('\nPer-class Results:')
for i in range(2):
    print(f'  {class_names[i]}: acc={per_class_acc[i]:.4f}, prec={per_class_prec[i]:.4f}, '
          f'rec={per_class_rec[i]:.4f}, f1={per_class_f1[i]:.4f}, support={per_class_sup[i]}')

import pandas as pd
pd.DataFrame([{
    'model': 'LSTM_Autoencoder', 'accuracy': acc, 'precision': prec,
    'recall': rec, 'f1': f1, 'auc': auc, 'fpr': fpr, 'fnr': fnr,
    'threshold': threshold, 'duration': duration
}]).to_csv(RESULT_FILE, index=False)

pd.DataFrame([{
    'model': 'LSTM_Autoencoder', 'class_id': i, 'class_name': class_names[i],
    'accuracy': per_class_acc[i], 'precision': per_class_prec[i],
    'recall': per_class_rec[i], 'f1': per_class_f1[i], 'support': int(per_class_sup[i]),
} for i in range(2)]).to_csv(PER_CLASS_RESULT_FILE, index=False)

json.dump({'threshold': float(threshold), 'val_mse_mean': float(val_errors.mean()),
           'val_mse_std': float(val_errors.std()), 'val_mse_all': val_errors.tolist()[:20]},
          open(THRESHOLD_FILE, 'w'), indent=2)

if os.path.exists(CKPT_PATH):
    os.remove(CKPT_PATH)
print(f'Results saved to {RESULT_FILE}')

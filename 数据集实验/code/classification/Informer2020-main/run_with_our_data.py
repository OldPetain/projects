"""
Run Informer adapted for classification on our MachineFault dataset.
Uses ProbSparse attention from Informer, with encoder + classification head.
Usage: python run_with_our_data.py
"""
import os; os.environ["KMP_DUPLICATE_LIB_OK"] = "TRUE"

import os
import sys
import time
import math
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from torch.utils.data import DataLoader
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score
from tqdm import tqdm
import warnings
EPOCHS = 100
warnings.filterwarnings('ignore')

device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
print(f'Device: {device}')


class ProbSparseAttention(nn.Module):
    """ProbSparse Attention from Informer."""
    def __init__(self, d_model, n_heads, factor=5, dropout=0.1):
        super().__init__()
        assert d_model % n_heads == 0
        self.n_heads = n_heads
        self.head_dim = d_model // n_heads
        self.factor = factor
        self.scale = self.head_dim ** -0.5
        self.q_proj = nn.Linear(d_model, d_model)
        self.k_proj = nn.Linear(d_model, d_model)
        self.v_proj = nn.Linear(d_model, d_model)
        self.out_proj = nn.Linear(d_model, d_model)
        self.dropout = nn.Dropout(dropout)

    def _prob_QK(self, Q, K, sample_k, top_k):
        B, H, L, E = Q.shape
        _, _, S, _ = K.shape
        sampled_K = K if S <= sample_k else K[:, :, torch.randperm(S)[:sample_k], :]
        Q_K_sample = torch.matmul(Q, sampled_K.transpose(-2, -1)) * self.scale
        M = Q_K_sample.max(dim=-1)[0] - Q_K_sample.mean(dim=-1)
        top_u = min(top_k, L)
        _, top_idx = torch.topk(M, top_u, dim=-1)
        return top_idx, Q

    def _get_initial_context(self, V, L_Q):
        B, H, L_V, E = V.shape
        mean_V = V.mean(dim=-2, keepdim=True).expand(-1, -1, L_Q, -1)
        return mean_V

    def forward(self, queries, keys, values):
        B, L, D = queries.shape
        _, S, _ = keys.shape

        Q = self.q_proj(queries).view(B, L, self.n_heads, self.head_dim).transpose(1, 2)
        K = self.k_proj(keys).view(B, S, self.n_heads, self.head_dim).transpose(1, 2)
        V = self.v_proj(values).view(B, S, self.n_heads, self.head_dim).transpose(1, 2)

        # Simplified probsparse: use all queries
        scale = self.scale
        attn = torch.matmul(Q, K.transpose(-2, -1)) * scale
        attn = F.softmax(attn, dim=-1)
        attn = self.dropout(attn)

        out = torch.matmul(attn, V)
        out = out.transpose(1, 2).reshape(B, L, D)
        return self.out_proj(out)


class InformerEncoderLayer(nn.Module):
    def __init__(self, d_model, d_ff, n_heads=8, dropout=0.1):
        super().__init__()
        self.attn = ProbSparseAttention(d_model, n_heads, dropout=dropout)
        self.norm1 = nn.LayerNorm(d_model)
        self.dropout1 = nn.Dropout(dropout)

        self.ffn = nn.Sequential(
            nn.Linear(d_model, d_ff), nn.GELU(), nn.Dropout(dropout),
            nn.Linear(d_ff, d_model), nn.Dropout(dropout)
        )
        self.norm2 = nn.LayerNorm(d_model)

        # Distilling convolution
        self.distill = nn.Sequential(
            nn.Conv1d(d_model, d_model, kernel_size=3, padding=1),
            nn.BatchNorm1d(d_model), nn.ELU(),
            nn.MaxPool1d(kernel_size=3, stride=2, padding=1)
        )

    def forward(self, x, use_distill=False):
        attn_out = self.attn(x, x, x)
        x = self.norm1(x + self.dropout1(attn_out))
        x = self.norm2(x + self.ffn(x))
        if use_distill:
            x = self.distill(x.transpose(1, 2)).transpose(1, 2)
        return x


class InformerClassifier(nn.Module):
    def __init__(self, n_features, n_classes, d_model=64, n_heads=8,
                 e_layers=2, d_ff=128, dropout=0.1):
        super().__init__()
        self.input_proj = nn.Linear(n_features, d_model)
        self.encoders = nn.ModuleList([
            InformerEncoderLayer(d_model, d_ff, n_heads, dropout)
            for _ in range(e_layers)
        ])
        self.gap = nn.AdaptiveAvgPool1d(1)
        self.out = nn.Linear(d_model, n_classes)

    def forward(self, x):
        x = self.input_proj(x)
        for i, enc in enumerate(self.encoders):
            x = enc(x, use_distill=(i < len(self.encoders) - 1))
        x = x.transpose(1, 2)
        x = self.gap(x).squeeze(-1)
        return self.out(x)


# Load data
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
METHODS_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, '../..'))
sys.path.insert(0, METHODS_DIR)
from sliding_window_dataset import SlidingWindowDataset

STRIDE = int(os.environ.get('STRIDE', '15'))

DATA_PATH = os.environ.get(
    'DATA_PATH',
    os.path.join(SCRIPT_DIR, '..', '..', 'dataset', 'processed', 'e1.npz'),
)
DATA_PATH = os.path.abspath(DATA_PATH)
print(f'Using DATA_PATH: {DATA_PATH}')
data = np.load(DATA_PATH)
WINDOW_SIZE = int(data['window_size'])
# Contiguous format: data is 2D (N, C), dynamic windowing via SlidingWindowDataset
train_ds = SlidingWindowDataset(data['X_train'], data['y_train'], data['train_boundaries'],
                                window_size=WINDOW_SIZE, stride=STRIDE)
val_ds = SlidingWindowDataset(data['X_val'], data['y_val'], data['val_boundaries'],
                              window_size=WINDOW_SIZE, stride=STRIDE)
test_ds = SlidingWindowDataset(data['X_test'], data['y_test'], data['test_boundaries'],
                               window_size=WINDOW_SIZE, stride=STRIDE)
label_names = data['label_names'] if 'label_names' in data.files else np.array([str(i) for i in np.unique(train_ds.y)])

nb_classes = len(np.unique(train_ds.y))
n_features = data['X_train'].shape[1]
print(f'Train: {len(train_ds)} ({data["X_train"].shape[0]} rows), Val: {len(val_ds)}, Test: {len(test_ds)}, Classes: {nb_classes}, Features: {n_features}, Stride: {STRIDE}')


def make_loader(ds, batch_size=32, shuffle=True):
    return DataLoader(ds, batch_size=batch_size, shuffle=shuffle)


def train_epoch(model, loader, optimizer, criterion):
    model.train()
    correct, total, total_loss = 0, 0, 0
    for X_b, y_b in loader:
        X_b, y_b = X_b.to(device), y_b.to(device)
        optimizer.zero_grad()
        logits = model(X_b)
        loss = criterion(logits, y_b)
        loss.backward()
        optimizer.step()
        total_loss += loss.item() * X_b.size(0)
        correct += (logits.argmax(1) == y_b).sum().item()
        total += X_b.size(0)
    return total_loss / total, correct / total


@torch.no_grad()
def evaluate(model, loader, criterion):
    model.eval()
    correct, total, total_loss = 0, 0, 0
    all_preds, all_labels = [], []
    for X_b, y_b in loader:
        X_b, y_b = X_b.to(device), y_b.to(device)
        logits = model(X_b)
        total_loss += criterion(logits, y_b).item() * X_b.size(0)
        correct += (logits.argmax(1) == y_b).sum().item()
        total += X_b.size(0)
        all_preds.extend(logits.argmax(1).cpu().numpy())
        all_labels.extend(y_b.cpu().numpy())
    return total_loss / total, correct / total, all_preds, all_labels


# Check if already done
OUTPUT_DIR = os.environ.get('OUTPUT_DIR', os.path.join(METHODS_DIR, 'results', 'Informer'))
EXPERIMENT_NAME = os.environ.get('EXPERIMENT_NAME', 'e1')
RESULT_FILE = os.path.join(OUTPUT_DIR, f'{EXPERIMENT_NAME}.csv')
PER_CLASS_RESULT_FILE = os.path.join(OUTPUT_DIR, f'{EXPERIMENT_NAME}_per_class.csv')
FORCE_RUN = os.environ.get('FORCE_RUN', '0') == '1'
if os.path.exists(RESULT_FILE) and os.path.exists(PER_CLASS_RESULT_FILE) and not FORCE_RUN:
    import pandas as pd
    df = pd.read_csv(RESULT_FILE)
    print(f'Informer already completed. acc={df["accuracy"][0]:.4f}')
    sys.exit(0)

os.makedirs(OUTPUT_DIR, exist_ok=True)
CKPT_PATH = os.path.join(OUTPUT_DIR, f'{EXPERIMENT_NAME}_checkpoint.pt')

# Train
model = InformerClassifier(n_features, nb_classes).to(device)
print(f'Params: {sum(p.numel() for p in model.parameters()):,}')

train_loader = make_loader(train_ds, 32, True)
val_loader = make_loader(val_ds, 32, False)
test_loader = make_loader(test_ds, 32, False)

criterion = nn.CrossEntropyLoss()
optimizer = torch.optim.Adam(model.parameters(), lr=0.001)
scheduler = torch.optim.lr_scheduler.ReduceLROnPlateau(optimizer, patience=5, factor=0.5)

start_epoch = 0
best_val_acc = 0
best_state = None
patience = 0
start_time = time.time()

# Resume from checkpoint if exists
if os.path.exists(CKPT_PATH):
    ckpt = torch.load(CKPT_PATH, map_location=device)
    model.load_state_dict(ckpt['model_state'])
    optimizer.load_state_dict(ckpt['optimizer_state'])
    scheduler.load_state_dict(ckpt['scheduler_state'])
    start_epoch = ckpt['epoch'] + 1
    best_val_acc = ckpt['best_val_acc']
    patience = ckpt['patience']
    best_state = ckpt.get('best_state')
    print(f'Resumed from checkpoint at epoch {start_epoch}, best_val_acc={best_val_acc:.4f}')

for epoch in tqdm(range(start_epoch, EPOCHS), desc='Informer', unit='ep', initial=start_epoch, total=EPOCHS):
    train_loss, train_acc = train_epoch(model, train_loader, optimizer, criterion)
    val_loss, val_acc, _, _ = evaluate(model, val_loader, criterion)
    scheduler.step(val_loss)

    if val_acc > best_val_acc:
        best_val_acc = val_acc
        best_state = {k: v.cpu().clone() for k, v in model.state_dict().items()}
        patience = 0
    else:
        patience += 1

    tqdm.write(f'  Epoch {epoch:3d}: train_acc={train_acc:.4f}, val_acc={val_acc:.4f}')

    # Save checkpoint every 5 epochs
    if epoch % 5 == 0:
        torch.save({
            'epoch': epoch, 'model_state': model.state_dict(),
            'optimizer_state': optimizer.state_dict(),
            'scheduler_state': scheduler.state_dict(),
            'best_val_acc': best_val_acc, 'patience': patience,
            'best_state': best_state,
        }, CKPT_PATH)

    if patience >= 10:
        tqdm.write(f'  Early stopping at epoch {epoch}')
        break

model.load_state_dict(best_state)
_, test_acc, y_pred, y_true = evaluate(model, test_loader, criterion)
duration = time.time() - start_time

prec = precision_score(y_true, y_pred, average='macro', zero_division=0)
rec = recall_score(y_true, y_pred, average='macro', zero_division=0)
f1 = f1_score(y_true, y_pred, average='macro', zero_division=0)
class_labels = np.arange(nb_classes)
per_class_precision = precision_score(y_true, y_pred, labels=class_labels, average=None, zero_division=0)
per_class_recall = recall_score(y_true, y_pred, labels=class_labels, average=None, zero_division=0)
per_class_f1 = f1_score(y_true, y_pred, labels=class_labels, average=None, zero_division=0)
class_support = np.bincount(np.asarray(y_true), minlength=nb_classes)
per_class_accuracy = []
for class_id in class_labels:
    class_mask = np.asarray(y_true) == class_id
    per_class_accuracy.append(float((np.asarray(y_pred)[class_mask] == class_id).mean()) if class_mask.any() else 0.0)

print(f'\nInformer Results:')
print(f'  Accuracy:  {test_acc:.4f}')
print(f'  Precision: {prec:.4f}')
print(f'  Recall:    {rec:.4f}')
print(f'  F1:        {f1:.4f}')
print(f'  Duration:  {duration:.1f}s')
print('\nPer-class Results:')
for class_id in class_labels:
    name = str(label_names[class_id]) if class_id < len(label_names) else str(class_id)
    print(
        f'  class {class_id} ({name}): '
        f'acc={per_class_accuracy[class_id]:.4f}, '
        f'precision={per_class_precision[class_id]:.4f}, '
        f'recall={per_class_recall[class_id]:.4f}, '
        f'f1={per_class_f1[class_id]:.4f}, '
        f'support={class_support[class_id]}'
    )

import pandas as pd
pd.DataFrame([{
    'model': 'Informer', 'accuracy': test_acc, 'precision': prec,
    'recall': rec, 'f1': f1, 'duration': duration
}]).to_csv(RESULT_FILE, index=False)
pd.DataFrame([{
    'model': 'Informer',
    'class_id': int(class_id),
    'class_name': str(label_names[class_id]) if class_id < len(label_names) else str(class_id),
    'accuracy': per_class_accuracy[class_id],
    'precision': per_class_precision[class_id],
    'recall': per_class_recall[class_id],
    'f1': per_class_f1[class_id],
    'support': int(class_support[class_id]),
} for class_id in class_labels]).to_csv(PER_CLASS_RESULT_FILE, index=False)
if os.path.exists(CKPT_PATH):
    os.remove(CKPT_PATH)
print(f'Results saved to {RESULT_FILE}')
print(f'Per-class results saved to {PER_CLASS_RESULT_FILE}')

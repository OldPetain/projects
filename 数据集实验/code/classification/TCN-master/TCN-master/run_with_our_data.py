"""
Run TCN classifier on our MachineFault dataset.
Usage: python run_with_our_data.py
"""
import os; os.environ["KMP_DUPLICATE_LIB_OK"] = "TRUE"

import os
import sys
import time
import numpy as np
import torch
import torch.nn as nn
from torch.utils.data import DataLoader
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score
from tqdm import tqdm
import warnings
EPOCHS = 100
warnings.filterwarnings('ignore')

# Add TCN module path
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'TCN'))

from tcn import TemporalConvNet

# Device
device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
print(f'Device: {device}')

# Load data
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
METHODS_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, '..', '..'))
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
train_ds = SlidingWindowDataset(data['X_train'], data['y_train'], data['train_boundaries'],
                                window_size=WINDOW_SIZE, stride=STRIDE)
val_ds = SlidingWindowDataset(data['X_val'], data['y_val'], data['val_boundaries'],
                              window_size=WINDOW_SIZE, stride=STRIDE)
test_ds = SlidingWindowDataset(data['X_test'], data['y_test'], data['test_boundaries'],
                               window_size=WINDOW_SIZE, stride=STRIDE)
label_names = data['label_names'] if 'label_names' in data.files else np.array([str(i) for i in np.unique(train_ds.y)])

input_shape = (WINDOW_SIZE, n_features := data['X_train'].shape[1])  # (T, C)
nb_classes = len(np.unique(train_ds.y))
n_features = data['X_train'].shape[1]
print(f'Train: {len(train_ds)} ({data["X_train"].shape[0]} rows), Val: {len(val_ds)}, Test: {len(test_ds)}, Classes: {nb_classes}, Features: {n_features}, Stride: {STRIDE}')


class TCNClassifier(nn.Module):
    def __init__(self, n_features, n_classes, num_channels=None, kernel_size=7, dropout=0.2):
        super().__init__()
        if num_channels is None:
            num_channels = [64, 64, 64, 64]
        self.tcn = TemporalConvNet(n_features, num_channels, kernel_size, dropout)
        self.gap = nn.AdaptiveAvgPool1d(1)
        self.fc = nn.Linear(num_channels[-1], n_classes)

    def forward(self, x):
        x = x.transpose(1, 2)  # (B, T, C) -> (B, C, T)
        x = self.tcn(x)
        x = self.gap(x).squeeze(-1)
        return self.fc(x)


def make_loader(ds, batch_size=32, shuffle=True):
    return DataLoader(ds, batch_size=batch_size, shuffle=shuffle)


def train_epoch(model, loader, optimizer, criterion):
    model.train()
    total_loss, correct, total = 0, 0, 0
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
    total_loss, correct, total = 0, 0, 0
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
OUTPUT_DIR = os.environ.get('OUTPUT_DIR', os.path.join(METHODS_DIR, 'results', 'TCN'))
EXPERIMENT_NAME = os.environ.get('EXPERIMENT_NAME', 'e1')
RESULT_FILE = os.path.join(OUTPUT_DIR, f'{EXPERIMENT_NAME}.csv')
PER_CLASS_RESULT_FILE = os.path.join(OUTPUT_DIR, f'{EXPERIMENT_NAME}_per_class.csv')
FORCE_RUN = os.environ.get('FORCE_RUN', '0') == '1'
if os.path.exists(RESULT_FILE) and os.path.exists(PER_CLASS_RESULT_FILE) and not FORCE_RUN:
    import pandas as pd
    df = pd.read_csv(RESULT_FILE)
    print(f'TCN already completed. acc={df["accuracy"][0]:.4f}')
    sys.exit(0)

os.makedirs(OUTPUT_DIR, exist_ok=True)
CKPT_PATH = os.path.join(OUTPUT_DIR, f'{EXPERIMENT_NAME}_checkpoint.pt')

# Train
model = TCNClassifier(input_shape[1], nb_classes).to(device)
print(f'TCN params: {sum(p.numel() for p in model.parameters()):,}')

train_loader = make_loader(train_ds, 32, True)
val_loader = make_loader(val_ds, 32, False)
test_loader = make_loader(test_ds, 32, False)

criterion = nn.CrossEntropyLoss()
optimizer = torch.optim.Adam(model.parameters(), lr=0.001)
scheduler = torch.optim.lr_scheduler.ReduceLROnPlateau(optimizer, patience=5, factor=0.5)

start_epoch = 0
best_val_acc = 0
best_state = None
patience_counter = 0
start_time = time.time()

# Resume from checkpoint if exists
if os.path.exists(CKPT_PATH):
    ckpt = torch.load(CKPT_PATH, map_location=device)
    model.load_state_dict(ckpt['model_state'])
    optimizer.load_state_dict(ckpt['optimizer_state'])
    scheduler.load_state_dict(ckpt['scheduler_state'])
    start_epoch = ckpt['epoch'] + 1
    best_val_acc = ckpt['best_val_acc']
    patience_counter = ckpt['patience_counter']
    best_state = ckpt.get('best_state')
    print(f'Resumed from checkpoint at epoch {start_epoch}, best_val_acc={best_val_acc:.4f}')

for epoch in tqdm(range(start_epoch, EPOCHS), desc='TCN', unit='ep', initial=start_epoch, total=EPOCHS):
    train_loss, train_acc = train_epoch(model, train_loader, optimizer, criterion)
    val_loss, val_acc, _, _ = evaluate(model, val_loader, criterion)
    scheduler.step(val_loss)

    if val_acc > best_val_acc:
        best_val_acc = val_acc
        best_state = {k: v.cpu().clone() for k, v in model.state_dict().items()}
        patience_counter = 0
    else:
        patience_counter += 1

    tqdm.write(f'  Epoch {epoch:3d}: train_acc={train_acc:.4f}, val_acc={val_acc:.4f}')

    # Save checkpoint every 5 epochs
    if epoch % 5 == 0:
        torch.save({
            'epoch': epoch, 'model_state': model.state_dict(),
            'optimizer_state': optimizer.state_dict(),
            'scheduler_state': scheduler.state_dict(),
            'best_val_acc': best_val_acc, 'patience_counter': patience_counter,
            'best_state': best_state,
        }, CKPT_PATH)

    if patience_counter >= 10:
        tqdm.write(f'  Early stopping at epoch {epoch}')
        break

model.load_state_dict(best_state)
test_loss, test_acc, y_pred, y_true = evaluate(model, test_loader, criterion)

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

print(f'\nTCN Results:')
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

# Save results and remove checkpoint
import pandas as pd
pd.DataFrame([{
    'model': 'TCN', 'accuracy': test_acc, 'precision': prec,
    'recall': rec, 'f1': f1, 'duration': duration
}]).to_csv(RESULT_FILE, index=False)
pd.DataFrame([{
    'model': 'TCN',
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

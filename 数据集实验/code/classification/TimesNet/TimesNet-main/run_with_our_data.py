"""TimesNet classifier for MachineFault dataset.
TimesNet: Temporal 2D-Variation Modeling (ICLR 2023)
Core idea: FFT to find top-k periods, reshape 1D->2D, apply Inception-style 2D conv.
Usage: python run_with_our_data.py"""
import os; os.environ["KMP_DUPLICATE_LIB_OK"] = "TRUE"

import os, sys, time, math, numpy as np, torch, torch.nn as nn
import torch.nn.functional as F
from torch.utils.data import DataLoader
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score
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
    os.path.join(SCRIPT_DIR, '..', 'dataset', 'processed', 'e1.npz'),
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
seq_len = WINDOW_SIZE
EPOCHS = 100
print(f'Train: {len(train_ds)} ({data["X_train"].shape[0]} rows), Val: {len(val_ds)}, Test: {len(test_ds)}, Classes: {nb_classes}, Features: {n_features}, Stride: {STRIDE}')


class InceptionBlock2D(nn.Module):
    """Multi-scale 2D convolution block"""
    def __init__(self, in_channels, out_channels):
        super().__init__()
        self.conv3 = nn.Conv2d(in_channels, out_channels // 4, 3, padding=1)
        self.conv5 = nn.Conv2d(in_channels, out_channels // 4, 5, padding=2)
        self.conv7 = nn.Conv2d(in_channels, out_channels // 4, 7, padding=3)
        self.conv1 = nn.Conv2d(in_channels, out_channels // 4, 1)

    def forward(self, x):
        return torch.cat([self.conv1(x), self.conv3(x), self.conv5(x), self.conv7(x)], dim=1)


class TimesBlock(nn.Module):
    """FFT-based period discovery + 2D conv"""
    def __init__(self, seq_len, d_model, top_k=5):
        super().__init__()
        self.seq_len = seq_len
        self.d_model = d_model
        self.top_k = top_k
        self.conv = nn.Sequential(InceptionBlock2D(d_model, d_model), nn.GELU(),
                                  InceptionBlock2D(d_model, d_model))

    def forward(self, x):
        B, T, D = x.shape
        # FFT to find periods
        xf = torch.fft.rfft(x.transpose(1, 2), dim=-1)
        amplitudes = xf.abs()
        _, top_list = torch.topk(amplitudes.mean(dim=1), self.top_k, dim=-1)
        top_list = top_list.detach().cpu().numpy()

        period_weights = F.softmax(torch.ones(self.top_k), dim=0).to(x.device)
        res = torch.zeros_like(x)

        for i in range(self.top_k):
            period = int(top_list[0, i]) + 1
            if period < 2 or period > T // 2:
                continue
            # Reshape to 2D
            length = (T // period) * period
            if length < period * 2:
                continue
            x_2d = x[:, :length, :].reshape(B, length // period, period, D).permute(0, 3, 1, 2)
            x_2d = self.conv(x_2d)
            x_1d = x_2d.permute(0, 2, 3, 1).reshape(B, -1, D)
            if x_1d.shape[1] < T:
                x_1d = F.pad(x_1d, (0, 0, 0, T - x_1d.shape[1]))
            res += period_weights[i] * x_1d[:, :T, :]

        return res / self.top_k


class TimesNetClassifier(nn.Module):
    def __init__(self, n_features, n_classes, seq_len, d_model=32, top_k=5, n_blocks=2):
        super().__init__()
        self.input_proj = nn.Linear(n_features, d_model)
        self.blocks = nn.ModuleList([TimesBlock(seq_len, d_model, top_k) for _ in range(n_blocks)])
        self.gap = nn.AdaptiveAvgPool1d(1)
        self.out = nn.Linear(d_model, n_classes)

    def forward(self, x):
        x = self.input_proj(x)
        for blk in self.blocks:
            x = x + blk(x)
        x = x.transpose(1, 2)
        x = self.gap(x).squeeze(-1)
        return self.out(x)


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
OUTPUT_DIR = os.environ.get('OUTPUT_DIR', os.path.join(METHODS_DIR, 'results', 'TimesNet'))
EXPERIMENT_NAME = os.environ.get('EXPERIMENT_NAME', 'e1')
RESULT_FILE = os.path.join(OUTPUT_DIR, f'{EXPERIMENT_NAME}.csv')
PER_CLASS_RESULT_FILE = os.path.join(OUTPUT_DIR, f'{EXPERIMENT_NAME}_per_class.csv')
FORCE_RUN = os.environ.get('FORCE_RUN', '0') == '1'
if os.path.exists(RESULT_FILE) and os.path.exists(PER_CLASS_RESULT_FILE) and not FORCE_RUN:
    import pandas as pd
    df = pd.read_csv(RESULT_FILE)
    print(f'TimesNet already completed. acc={df["accuracy"][0]:.4f}')
    sys.exit(0)

os.makedirs(OUTPUT_DIR, exist_ok=True)
CKPT_PATH = os.path.join(OUTPUT_DIR, f'{EXPERIMENT_NAME}_checkpoint.pt')

model = TimesNetClassifier(n_features, nb_classes, seq_len).to(device)
print(f'TimesNet params: {sum(p.numel() for p in model.parameters()):,}')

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

if os.path.exists(CKPT_PATH):
    ckpt = torch.load(CKPT_PATH, map_location=device)
    model.load_state_dict(ckpt['model_state'])
    optimizer.load_state_dict(ckpt['optimizer_state'])
    scheduler.load_state_dict(ckpt['scheduler_state'])
    start_epoch = ckpt['epoch'] + 1
    best_val_acc = ckpt['best_val_acc']
    patience = ckpt['patience']
    best_state = ckpt.get('best_state')
    print(f'Resumed from epoch {start_epoch}, best_val_acc={best_val_acc:.4f}')

for epoch in tqdm(range(start_epoch, EPOCHS), desc='TimesNet', unit='ep', initial=start_epoch, total=EPOCHS):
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
    if epoch % 5 == 0:
        torch.save({'epoch': epoch, 'model_state': model.state_dict(),
                    'optimizer_state': optimizer.state_dict(),
                    'scheduler_state': scheduler.state_dict(),
                    'best_val_acc': best_val_acc, 'patience': patience,
            'best_state': best_state}, CKPT_PATH)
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

print(f'\nTimesNet Results:')
print(f'  Accuracy: {test_acc:.4f}  Precision: {prec:.4f}  Recall: {rec:.4f}  F1: {f1:.4f}  Time: {duration:.1f}s')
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
pd.DataFrame([{'model': 'TimesNet', 'accuracy': test_acc, 'precision': prec,
               'recall': rec, 'f1': f1, 'duration': duration}]).to_csv(RESULT_FILE, index=False)
pd.DataFrame([{
    'model': 'TimesNet',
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

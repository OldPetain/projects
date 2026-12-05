"""
Channel ablation for CLASSIFICATION — 4 models x 17 experiments.
Covers all 4 architecture types: Frequency, Recurrent, Convolutional, Attention.
Resume-safe: saves partial results after each (model, experiment) pair.

Usage (PowerShell):
  cd D:\vscode_project\Dataset\methods
  python classification_channel_ablation.py

Output: feature_engineer/results/classification_ablation/
"""
import os, sys, time, math, json, numpy as np, torch, torch.nn as nn, pandas as pd
import torch.nn.functional as F
from torch.utils.data import DataLoader
from sklearn.metrics import accuracy_score, f1_score
from tqdm import tqdm

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, SCRIPT_DIR)
from sliding_window_dataset import SlidingWindowDataset

device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
print(f'Device: {device}')

OUT_DIR = "d:/vscode_project/Dataset/feature_engineer/results/classification_ablation"
os.makedirs(OUT_DIR, exist_ok=True)

STRIDE = 15
EXPS = ['e1','e2','e3','e4','e5',
        'g1to2','g1to3','g1to4','g2to1','g2to3','g2to4',
        'g3to1','g3to2','g3to4','g4to1','g4to2','g4to3']

MODELS = ['FreRA', 'LSTM', 'ModernTCN', 'Transformer']

CHANNEL_GROUPS = {
    "Accel-A1(18ch)": list(range(0, 18)),
    "Temperature(5ch)": list(range(18, 23)),
    "Pressure(1ch)":   [23],
    "Strain(5ch)":     list(range(24, 29)),
    "Accel-A0(15ch)":  list(range(29, 44)),
    "Tacho(4ch)":      list(range(44, 48)),
}

CH_NAMES = [
    "A11X","A11Y","A11Z","A12X","A12Y","A12Z",
    "A13X","A13Y","A13Z","A14X","A14Y","A14Z",
    "A15X","A15Y","A15Z","A16X","A16Y","A16Z",
    "T01","T02","T03","T04","T05","P4B",
    "E01","E02","E03","E04","E05",
    "A01X","A01Y","A01Z","A02X","A02Y","A02Z",
    "A03X","A03Y","A03Z","A04X","A04Y","A04Z",
    "A05X","A05Y","A05Z",
    "Tacho1","Tacho2","raw_Tacho1","raw_Tacho2",
]

# ---- Model Definitions (4 architecture types) ----

# 1) FreRA: Frequency-domain FCN backbone
class FCNBackbone(nn.Module):
    def __init__(self, n_channels, n_classes, out_channels=64):
        super().__init__()
        def block(ci, co):
            return nn.Sequential(
                nn.Conv1d(ci, co//2, 8, padding=3), nn.InstanceNorm1d(co//2), nn.PReLU(),
                nn.Conv1d(co//2, co//2, 5, padding=2), nn.InstanceNorm1d(co//2), nn.PReLU(),
                nn.Conv1d(co//2, co, 3, padding=1), nn.InstanceNorm1d(co), nn.PReLU(),
            )
        self.conv1 = block(n_channels, out_channels)
        self.conv2 = block(out_channels, out_channels)
        self.conv3 = block(out_channels, out_channels)
        self.gap = nn.AdaptiveAvgPool1d(1)
        self.fc = nn.Linear(out_channels, n_classes)

    def forward(self, x):
        x = x.transpose(1, 2)   # (B,T,C) -> (B,C,T)
        x = self.conv1(x); x = self.conv2(x); x = self.conv3(x)
        x = self.gap(x).squeeze(-1)
        return self.fc(x)


# 2) LSTM: Bidirectional recurrent
class LSTMClassifier(nn.Module):
    def __init__(self, n_features, n_classes, hidden=128, num_layers=2, dropout=0.2):
        super().__init__()
        self.lstm = nn.LSTM(n_features, hidden, num_layers, batch_first=True,
                            bidirectional=True, dropout=dropout)
        self.gap = nn.AdaptiveAvgPool1d(1)
        self.fc = nn.Linear(hidden * 2, n_classes)

    def forward(self, x):
        x, _ = self.lstm(x)                      # (B,T,2H)
        x = self.gap(x.transpose(1, 2)).squeeze(-1)
        return self.fc(x)


# 3) ModernTCN: Depthwise separable conv
class ConvBlock(nn.Module):
    def __init__(self, channels, kernel_size=7, expansion=2):
        super().__init__()
        hidden = channels * expansion
        self.block = nn.Sequential(
            nn.Conv1d(channels, hidden, 1), nn.GELU(),
            nn.Conv1d(hidden, hidden, kernel_size, padding=kernel_size//2, groups=hidden), nn.GELU(),
            nn.Conv1d(hidden, channels, 1),
        )
        self.norm = nn.BatchNorm1d(channels)

    def forward(self, x):
        return self.norm(x + self.block(x))

class ModernTCNClassifier(nn.Module):
    def __init__(self, n_features, n_classes, channels=64, kernel_size=7, n_blocks=3, dropout=0.1):
        super().__init__()
        self.stem = nn.Conv1d(n_features, channels, 1)
        self.blocks = nn.Sequential(*[ConvBlock(channels, kernel_size) for _ in range(n_blocks)])
        self.gap = nn.AdaptiveAvgPool1d(1)
        self.fc = nn.Linear(channels, n_classes)
        self.dropout = nn.Dropout(dropout)

    def forward(self, x):
        x = self.stem(x.transpose(1, 2))
        x = self.blocks(x)
        x = self.gap(x).squeeze(-1)
        return self.fc(self.dropout(x))


# 4) Transformer: Self-attention
class PositionalEncoding(nn.Module):
    def __init__(self, d_model, max_len=5000, dropout=0.1):
        super().__init__()
        self.dropout = nn.Dropout(dropout)
        pe = torch.zeros(max_len, d_model)
        position = torch.arange(0, max_len).unsqueeze(1).float()
        div_term = torch.exp(torch.arange(0, d_model, 2).float() * (-math.log(10000.0) / d_model))
        pe[:, 0::2] = torch.sin(position * div_term)
        pe[:, 1::2] = torch.cos(position * div_term)
        self.register_buffer('pe', pe.unsqueeze(0))

    def forward(self, x):
        return self.dropout(x + self.pe[:, :x.size(1), :])

class TransformerClassifier(nn.Module):
    def __init__(self, n_features, n_classes, d_model=64, n_heads=8, n_layers=2, d_ff=128, dropout=0.1):
        super().__init__()
        self.input_proj = nn.Linear(n_features, d_model)
        self.pos_enc = PositionalEncoding(d_model, dropout=dropout)
        encoder_layer = nn.TransformerEncoderLayer(d_model, n_heads, d_ff, dropout,
                                                    batch_first=True, activation='gelu')
        self.encoder = nn.TransformerEncoder(encoder_layer, n_layers)
        self.gap = nn.AdaptiveAvgPool1d(1)
        self.out = nn.Linear(d_model, n_classes)

    def forward(self, x):
        x = self.input_proj(x)
        x = self.pos_enc(x)
        x = self.encoder(x)
        x = self.gap(x.transpose(1, 2)).squeeze(-1)
        return self.out(x)


def build_model(model_name, n_channels, n_classes):
    if model_name == 'FreRA':
        return FCNBackbone(n_channels, n_classes)
    elif model_name == 'LSTM':
        return LSTMClassifier(n_channels, n_classes)
    elif model_name == 'ModernTCN':
        return ModernTCNClassifier(n_channels, n_classes)
    elif model_name == 'Transformer':
        return TransformerClassifier(n_channels, n_classes)
    else:
        raise ValueError(f'Unknown model: {model_name}')


# ---- Training ----
def train_model(model, train_ds, val_ds, epochs=50):
    model = model.to(device)
    tl = DataLoader(train_ds, 32, True); vl = DataLoader(val_ds, 32, False)
    opt = torch.optim.Adam(model.parameters(), lr=0.001)
    sched = torch.optim.lr_scheduler.ReduceLROnPlateau(opt, patience=5, factor=0.5)
    crit = nn.CrossEntropyLoss()
    best_acc, best_st, patience = 0, None, 0
    pbar = tqdm(range(epochs), desc='  Train', unit='ep', leave=False)
    for ep in pbar:
        model.train()
        for Xb, yb in tl:
            Xb, yb = Xb.to(device), yb.to(device)
            opt.zero_grad(); loss = crit(model(Xb), yb); loss.backward(); opt.step()
        model.eval()
        correct, total = 0, 0
        with torch.no_grad():
            for Xb, yb in vl:
                pred = model(Xb.to(device)).argmax(1)
                correct += (pred == yb.to(device)).sum().item(); total += yb.size(0)
        va = correct / total; sched.step(1 - va)
        if va > best_acc: best_acc = va; best_st = {k: v.cpu().clone() for k, v in model.state_dict().items()}; patience = 0
        else: patience += 1
        pbar.set_postfix({'val_acc': f'{va:.4f}', 'best': f'{best_acc:.4f}', 'pat': patience})
        if patience >= 10: break
    model.load_state_dict(best_st)
    return model, best_acc


# ---- Evaluation ----
@torch.no_grad()
def evaluate_with_ablation(model, test_ds, ablate_channels=None):
    model.eval()
    all_preds, all_labels = [], []
    for Xb, yb in DataLoader(test_ds, 256, False):
        Xb = Xb.clone()
        if ablate_channels is not None and len(ablate_channels) > 0:
            Xb[:, :, ablate_channels] = 0.0
        logits = model(Xb.to(device))
        all_preds.extend(logits.argmax(1).cpu().numpy())
        all_labels.extend(yb.numpy())
    return np.array(all_preds), np.array(all_labels)


def run_experiment(model_name, exp_name):
    """Train model, ablate channels + groups. Returns (results_list, success_bool)."""
    data_path = os.path.join(SCRIPT_DIR, 'dataset', 'processed', f'{exp_name}.npz')
    if not os.path.exists(data_path):
        print(f'  [SKIP] {data_path} not found')
        return None, False

    data = np.load(data_path, allow_pickle=True)
    WS = int(data['window_size']); nf = data['X_train'].shape[1]
    train_ds = SlidingWindowDataset(data['X_train'], data['y_train'], data['train_boundaries'], WS, STRIDE)
    val_ds   = SlidingWindowDataset(data['X_val'],   data['y_val'],   data['val_boundaries'],   WS, STRIDE)
    test_ds  = SlidingWindowDataset(data['X_test'],  data['y_test'],  data['test_boundaries'],  WS, STRIDE)
    n_classes = len(np.unique(data['y_train'])); n_channels = nf

    model = build_model(model_name, n_channels, n_classes)
    t0 = time.time()
    model, val_acc = train_model(model, train_ds, val_ds)
    train_time = time.time() - t0

    preds_full, labels = evaluate_with_ablation(model, test_ds)
    base_acc = accuracy_score(labels, preds_full)
    base_f1  = f1_score(labels, preds_full, average='macro', zero_division=0)
    is_cross = exp_name.startswith('g')

    results = []

    # Per-channel
    ch_iter = tqdm(range(n_channels), desc=f'  ch[{model_name[:4]}|{exp_name}]', unit='ch', leave=False)
    for ch in ch_iter:
        preds, _ = evaluate_with_ablation(model, test_ds, ablate_channels=[ch])
        acc = accuracy_score(labels, preds)
        f1  = f1_score(labels, preds, average='macro', zero_division=0)
        results.append({
            'model': model_name, 'experiment': exp_name, 'is_cross': is_cross,
            'channel': ch, 'channel_name': CH_NAMES[ch] if ch < len(CH_NAMES) else f'ch{ch}',
            'base_accuracy': base_acc, 'base_f1': base_f1,
            'ablated_accuracy': acc, 'ablated_f1': f1,
            'delta_accuracy': acc - base_acc, 'delta_f1': f1 - base_f1,
        })
        ch_iter.set_postfix({'d_acc': f'{acc-base_acc:+.4f}'})

    # Per-group
    for gname, chs in CHANNEL_GROUPS.items():
        valid_chs = [c for c in chs if c < n_channels]
        if len(valid_chs) == 0: continue
        preds, _ = evaluate_with_ablation(model, test_ds, ablate_channels=valid_chs)
        acc = accuracy_score(labels, preds)
        f1  = f1_score(labels, preds, average='macro', zero_division=0)
        results.append({
            'model': model_name, 'experiment': exp_name, 'is_cross': is_cross,
            'channel': -1, 'channel_name': f'GROUP:{gname}',
            'base_accuracy': base_acc, 'base_f1': base_f1,
            'ablated_accuracy': acc, 'ablated_f1': f1,
            'delta_accuracy': acc - base_acc, 'delta_f1': f1 - base_f1,
        })

    return results, True


# ---- Checkpoint (per model+experiment) ----
PARTIAL_CSV = os.path.join(OUT_DIR, '_partial.csv')
DONE_FILE   = os.path.join(OUT_DIR, '_done.txt')

def load_done():
    if not os.path.exists(DONE_FILE): return set()
    with open(DONE_FILE, 'r') as f:
        return set(line.strip() for line in f if line.strip())

def save_done(key):
    with open(DONE_FILE, 'a') as f:
        f.write(key + '\n')


# ---- Main ----
if __name__ == '__main__':
    total_jobs = len(MODELS) * len(EXPS)
    total_chs  = total_jobs * (48 + len(CHANNEL_GROUPS))
    print('=' * 65)
    print(f'  Classification Channel Ablation')
    print(f'  Models: {MODELS}')
    print(f'  Experiments: {len(EXPS)}')
    print(f'  Device: {device}')
    print(f'  Total jobs: {total_jobs}  |  Total evaluations: {total_chs}')
    print(f'  Est. time: ~3-4 hours')
    print('=' * 65)

    done = load_done()
    if done:
        print(f'\n  Resume: {len(done)}/{total_jobs} already done')

    all_results = pd.read_csv(PARTIAL_CSV) if os.path.exists(PARTIAL_CSV) else pd.DataFrame()

    outer = tqdm(MODELS, desc='Models', unit='model')
    for model_name in outer:
        inner = tqdm(EXPS, desc=f'  [{model_name}]', unit='exp', leave=False)
        for exp in inner:
            job_key = f'{model_name}|{exp}'
            if job_key in done:
                inner.set_postfix({'status': 'skipped'})
                continue

            inner.set_postfix({'status': 'running'})
            t_start = time.time()
            try:
                results, ok = run_experiment(model_name, exp)
            except Exception as e:
                print(f'\n  [ERROR] {model_name}/{exp}: {e}')
                import traceback; traceback.print_exc()
                continue

            if ok and results:
                all_results = pd.concat([all_results, pd.DataFrame(results)], ignore_index=True)
                save_done(job_key)
                all_results.to_csv(PARTIAL_CSV, index=False)
                elapsed = time.time() - t_start
                inner.set_postfix({
                    'done': f'{elapsed:.0f}s',
                    'acc': f'{results[0]["base_accuracy"]:.4f}',
                })

    # Final save
    if len(all_results) == 0:
        print('\nNo results.'); sys.exit(1)

    final_path = os.path.join(OUT_DIR, 'classification_ablation_all.csv')
    all_results.to_csv(final_path, index=False)
    print(f'\nFinal: {final_path}  ({len(all_results)} rows)')

    # ---- Summary per model ----
    print('\n' + '=' * 65)
    print('  SUMMARY BY MODEL')
    print('=' * 65)

    for model_name in MODELS:
        mdf = all_results[all_results['model'] == model_name]
        if len(mdf) == 0: continue
        ch_df = mdf[mdf['channel'] >= 0]
        grp_df = mdf[mdf['channel'] == -1]
        same = mdf[~mdf['is_cross']]
        cross = mdf[mdf['is_cross']]

        print(f'\n--- {model_name} ---')
        print(f'  base_acc same={same["base_accuracy"].mean():.4f}  cross={cross["base_accuracy"].mean():.4f}')

        # Top channels
        ch_imp = ch_df.groupby(['channel', 'channel_name'])['delta_accuracy'].mean().sort_values()
        top3 = ch_imp.head(3)
        bot3 = ch_imp.tail(3)
        for (ch, name), v in top3.items():
            print(f'  TOP_IMP  ch{ch:3d} {name:>12s}  delta_acc={v:+.4f}')
        for (ch, name), v in reversed(list(bot3.items())):
            print(f'  TOP_HLP  ch{ch:3d} {name:>12s}  delta_acc={v:+.4f}')

        # Groups
        grp_imp = grp_df.groupby('channel_name')['delta_accuracy'].mean().sort_values()
        for name, v in grp_imp.items():
            tag = name.replace('GROUP:', '')
            print(f'  GROUP    {tag:30s}  delta_acc={v:+.4f}')

    print('\nDone.')

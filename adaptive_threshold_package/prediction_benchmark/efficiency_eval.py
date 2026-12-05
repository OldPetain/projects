"""Early detection efficiency evaluation.
Measures how quickly each model detects faults after onset.
Usage: python efficiency_eval.py [--model CNN_Autoencoder] [--experiment e1]
"""
import os, sys, json, time, numpy as np, torch, torch.nn as nn, torch.nn.functional as F
from torch.utils.data import DataLoader
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
import pandas as pd

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.abspath(os.path.join(SCRIPT_DIR, '..')))
from sliding_window_dataset import SlidingWindowDataset

METHODS_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, '..'))
RESULTS = os.path.join(METHODS_DIR, 'results_early_prediction')
EFF_DIR = os.path.join(RESULTS, 'efficiency')
os.makedirs(EFF_DIR, exist_ok=True)
device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
STRIDE_VAL = 15

# ---- CNN Model (inline) ----
class CNNAutoEncoder(nn.Module):
    def __init__(self, n_features, channels=(64, 32, 16), kernel=7):
        super().__init__()
        layers = []; in_ch = n_features
        for ch in channels:
            layers.extend([nn.Conv1d(in_ch, ch, kernel, padding=kernel//2),
                           nn.BatchNorm1d(ch), nn.ReLU(), nn.MaxPool1d(2)])
            in_ch = ch
        self.encoder = nn.Sequential(*layers)
        dec = []; rev = list(reversed(channels))
        for i, ch in enumerate(rev[:-1]):
            nxt = rev[i+1] if i+1 < len(rev) else rev[-1]
            dec.extend([nn.ConvTranspose1d(ch, nxt, kernel, stride=2, padding=kernel//2, output_padding=1),
                        nn.BatchNorm1d(nxt), nn.ReLU()])
        self.decoder = nn.Sequential(*dec)
        self.final = nn.Conv1d(channels[0], n_features, kernel, padding=kernel//2)

    def forward(self, x):
        T = x.shape[1]; enc = self.encoder(x.transpose(1, 2))
        dec = self.decoder(enc); out = self.final(dec).transpose(1, 2)
        if out.shape[1] > T: out = out[:, :T, :]
        elif out.shape[1] < T: out = F.pad(out, (0, 0, 0, T-out.shape[1]))
        return out

def train_model(model, tr_ds, v_ds, model_name, exp_name):
    """Train and save model if needed. Returns model with best weights."""
    ckpt_path = os.path.join(RESULTS, model_name, f'{exp_name}_checkpoint.pt')
    tl = DataLoader(tr_ds, 32, True); vl = DataLoader(v_ds, 32, False)
    opt = torch.optim.Adam(model.parameters(), lr=0.001)
    sched = torch.optim.lr_scheduler.ReduceLROnPlateau(opt, patience=5, factor=0.5)
    best_vl, best_st, pat = float('inf'), None, 0
    for ep in range(100):
        model.train()
        for X_b, _ in tl: X_b=X_b.to(device); opt.zero_grad(); loss=F.mse_loss(model(X_b),X_b); loss.backward(); opt.step()
        model.eval()
        ve = [F.mse_loss(model(X_b.to(device)), X_b.to(device), reduction='none').mean(dim=(1,2)).detach().cpu().numpy() for X_b,_ in vl]
        vl_avg = np.concatenate(ve).mean(); sched.step(vl_avg)
        if vl_avg < best_vl: best_vl=vl_avg; best_st={k:v.cpu().clone() for k,v in model.state_dict().items()}; pat=0
        else: pat+=1
        if pat>=10: break
    model.load_state_dict(best_st)
    torch.save({'best_state': best_st}, ckpt_path)
    # threshold
    v_errs = np.concatenate([F.mse_loss(model(X_b.to(device)),X_b.to(device),reduction='none').mean(dim=(1,2)).detach().cpu().numpy() for X_b,_ in vl])
    return model, v_errs.mean() + 3*v_errs.std()

@torch.no_grad()
def evaluate_sequential(model, te_ds, threshold):
    """Evaluate detection delay sequentially.
    Returns per-sample (score, label, pred) in time order.
    """
    model.eval(); results = []
    for i in range(len(te_ds)):
        x, label = te_ds[i]
        recon = model(x.unsqueeze(0).to(device))
        mse = F.mse_loss(recon, x.unsqueeze(0).to(device), reduction='none').mean().item()
        pred = int(mse > threshold)
        results.append({'window_idx': i, 'mse': mse, 'pred': pred,
                        'true_label': int(label.item()), 'is_fault': int(label.item() > 0)})
    return results

# ---- Main ----
exps = ['e1','e2','e3','e4','e5','g1to2','g1to3','g1to4','g2to1','g2to3','g2to4',
        'g3to1','g3to2','g3to4','g4to1','g4to2','g4to3']

all_summary = []

for MODEL_NAME in ['CNN_Autoencoder', 'LSTM_Autoencoder']:
    for EXP in exps:
        # Check if already done
        out_csv = os.path.join(EFF_DIR, f'{MODEL_NAME}_{EXP}_efficiency.csv')
        if os.path.exists(out_csv):
            df = pd.read_csv(out_csv)
        else:
            # Load data + train + evaluate
            data = np.load(os.path.join(METHODS_DIR, 'dataset', 'processed', f'{EXP}.npz'))
            WS = int(data['window_size']); n_feat = data['X_train'].shape[1]
            Xtr_h = data['X_train'][data['y_train']==0]; ytr_h = data['y_train'][data['y_train']==0]
            Xv_h = data['X_val'][data['y_val']==0]; yv_h = data['y_val'][data['y_val']==0]
            tr_ds = SlidingWindowDataset(Xtr_h, ytr_h, [(0,len(Xtr_h))], WS, STRIDE_VAL)
            v_ds = SlidingWindowDataset(Xv_h, yv_h, [(0,len(Xv_h))], WS, STRIDE_VAL)
            te_ds = SlidingWindowDataset(data['X_test'], data['y_test'], data['test_boundaries'], WS, STRIDE_VAL)

            print(f'{MODEL_NAME} {EXP}: train={len(tr_ds)} val={len(v_ds)} test={len(te_ds)}', end='')

            model = CNNAutoEncoder(n_feat).to(device)
            model, threshold = train_model(model, tr_ds, v_ds, MODEL_NAME, EXP)
            results = evaluate_sequential(model, te_ds, threshold)

            is_fault_arr = np.array([r['is_fault'] for r in results])
            fault_onset = int(np.argmax(is_fault_arr)) if is_fault_arr.any() else len(is_fault_arr)

            detected = False
            for r in results:
                if r['is_fault'] and not detected and r['pred'] == 1:
                    r['detection_delay'] = max(0, r['window_idx'] - fault_onset)
                    detected = True
                elif r['is_fault']:
                    r['detection_delay'] = -1 if r['pred']==0 else max(0, r['window_idx'] - fault_onset)
                else:
                    r['detection_delay'] = 0

            df = pd.DataFrame(results)
            df.to_csv(out_csv, index=False)
            print(f' -> saved {len(df)} windows')

        # Compute detection metrics from df (works for both pre-existing and new)
        fault_df = df[df['is_fault']==1]
        fault_onset = int(df[df['is_fault']==1]['window_idx'].min()) if len(fault_df) else 0
        first_hit = int(fault_df[fault_df['pred']==1]['window_idx'].min()) if (fault_df['pred']==1).any() else -1
        total_fault = len(fault_df)
        delay = (first_hit - fault_onset) if first_hit >= 0 else total_fault
        score = max(0, 1 - delay / max(1, total_fault)) if first_hit >= 0 else 0

        all_summary.append({
            'model': MODEL_NAME, 'experiment': EXP,
            'fault_onset_idx': fault_onset,
            'first_detection_idx': first_hit,
            'detection_delay_windows': delay,
            'detection_delay_steps': delay * STRIDE_VAL,
            'detection_score': score,
            'total_fault_windows': total_fault,
        })

# Save summary
summary_df = pd.DataFrame(all_summary)
summary_df.to_csv(os.path.join(EFF_DIR, 'detection_delay_summary.csv'), index=False)

print()
print('=== Detection Efficiency Summary ===')
for m in summary_df['model'].unique():
    md = summary_df[summary_df['model']==m]
    hits = (md['detection_delay_windows'] >= 0).sum()
    avg_score = md['detection_score'].mean()
    avg_delay = md[md['detection_delay_windows']>=0]['detection_delay_steps'].mean()
    print(f'{m}: avg_score={avg_score:.4f}  avg_delay={avg_delay:.0f} steps  detected={hits}/{len(md)}')

# Plot cumulative detection curve for best experiment
best_exp = summary_df.loc[summary_df['detection_score'].idxmax()]
print(f'\nBest: {best_exp["model"]} on {best_exp["experiment"]} score={best_exp["detection_score"]:.4f}')

fig, ax = plt.subplots(figsize=(10, 6))
for MODEL_NAME in ['CNN_Autoencoder', 'LSTM_Autoencoder']:
    df = pd.read_csv(os.path.join(EFF_DIR, f'{MODEL_NAME}_e1_efficiency.csv'))
    fault_df = df[df['is_fault']==1].copy()
    fault_df['cum_detected'] = (fault_df['pred']==1).cumsum() / len(fault_df)
    ax.plot(fault_df['window_idx'].values, fault_df['cum_detected'].values, lw=2,
            label=f'{MODEL_NAME} (score={summary_df[(summary_df.model==MODEL_NAME)&(summary_df.experiment=="e1")]["detection_score"].values[0]:.3f})')
ax.axhline(1.0, color='black', linestyle=':', alpha=0.3)
ax.set_xlabel('Window Index (time →)'); ax.set_ylabel('Cumulative Detection Rate')
ax.set_title('Cumulative Fault Detection — e1'); ax.legend(); ax.grid(alpha=0.3)
plt.tight_layout()
plt.savefig(os.path.join(EFF_DIR, 'cumulative_detection_e1.png'), dpi=150)
print(f'Saved: cumulative_detection_e1.png')
print('Done.')

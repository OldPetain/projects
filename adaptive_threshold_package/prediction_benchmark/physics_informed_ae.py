"""
Physics-Informed CNN Autoencoder for Cross-Condition Fault Detection.
Adds physical residual terms to prevent high-variance channels dominating MSE.

Paper references:
  [1] Raissi et al. (2019) "Physics-informed neural networks..." JCP, 378, 686-707.
      → L_total = L_data + lambda * L_physics
  [2] Xu et al. (2024) "Physics-informed probabilistic deep network..."
      Advanced Engineering Informatics, 62, 102806.
      → Bearing fault characteristic frequencies as physical labels.
  [3] Jeong et al. (2024) "BiVi-GAN: Bivariate Vibration GAN." Sensors, 24(6), 1765.
      → Physics-informed loss with order analysis for vibration data.
  [4] Liu et al. (2025) "Hierarchical PINN for Rotor System Health Assessment."
      IEEE T-ASE, 22, 10392-10405.
      → Physical guidance separates fault terms from healthy dynamics.

Physics constraints:
  (a) Thermal equilibrium: T ≈ alpha * P_load + beta
  (b) Spectral concentration: energy at shaft harmonics + bearing fault freqs

Usage:
  python physics_informed_ae.py --exp e1              # single experiment
  python physics_informed_ae.py --exp all              # all 17 experiments
  python physics_informed_ae.py --ablation             # lambda sweep on e1+g1to2
"""
import os, sys, argparse, time, numpy as np
import torch, torch.nn as nn, torch.nn.functional as F
from torch.utils.data import DataLoader
import pandas as pd
from tqdm import tqdm

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.abspath(os.path.join(SCRIPT_DIR, '..')))
from sliding_window_dataset import SlidingWindowDataset

device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
M = os.path.abspath(os.path.join(SCRIPT_DIR, '..'))
OUT = os.path.join(M, 'results_physics_ae')
os.makedirs(OUT, exist_ok=True)
STRIDE = 15

# ── Operating Condition Parameters ──────────────────────────
COND_PARAMS = {
    # exp: (rpm, kw) for training condition
    'e1': (900, 37), 'e2': (1134, 74), 'e3': (1429, 148), 'e4': (1539, 185),
    'e5': (900, 37),
    'g1to2': (900, 37), 'g1to3': (900, 37), 'g1to4': (900, 37),
    'g2to1': (1134, 74), 'g2to3': (1134, 74), 'g2to4': (1134, 74),
    'g3to1': (1429, 148), 'g3to2': (1429, 148), 'g3to4': (1429, 148),
    'g4to1': (1539, 185), 'g4to2': (1539, 185), 'g4to3': (1539, 185),
}

# ── CNN Autoencoder ─────────────────────────────────────────
class CNNAutoEncoder(nn.Module):
    def __init__(self, n_features, channels=(64, 32, 16), kernel=7):
        super().__init__()
        enc = []; in_ch = n_features
        for ch in channels:
            enc.extend([nn.Conv1d(in_ch, ch, kernel, padding=kernel//2),
                        nn.BatchNorm1d(ch), nn.ReLU(), nn.MaxPool1d(2)])
            in_ch = ch
        self.encoder = nn.Sequential(*enc)
        dec = []; rev = list(reversed(channels))
        for i, ch in enumerate(rev[:-1]):
            nxt = rev[i+1] if i+1 < len(rev) else rev[-1]
            dec.extend([nn.ConvTranspose1d(ch, nxt, kernel, stride=2, padding=kernel//2, output_padding=1),
                        nn.BatchNorm1d(nxt), nn.ReLU()])
        self.decoder = nn.Sequential(*dec)
        self.final = nn.Conv1d(channels[0], n_features, kernel, padding=kernel//2)

    def forward(self, x):
        T = x.shape[1]
        enc = self.encoder(x.transpose(1, 2))
        dec = self.decoder(enc)
        out = self.final(dec).transpose(1, 2)
        if out.shape[1] > T: out = out[:, :T, :]
        elif out.shape[1] < T: out = F.pad(out, (0, 0, 0, T-out.shape[1]))
        return out


# ═══════════════════════════════════════════════════════════════
#  PHYSICS LOSSES  [1] Raissi et al. (2019): L = L_data + λ·L_phys
# ═══════════════════════════════════════════════════════════════

def thermal_equilibrium_loss(x_recon, kw, temp_chs=(18,19,20,21,22)):
    """
    [Physics] Conservation of energy: T_mean ≈ 20 + 0.25*kW (±15°C).
    Reference: Fundamental thermodynamics; PINN boundary condition [1].
    Penalizes physically implausible temperature reconstructions.
    """
    temp_means = x_recon[:, :, temp_chs].mean(dim=1)  # (B, n_temp)
    expected = 20.0 + 0.25 * kw
    lower, upper = expected - 15.0, expected + 15.0
    return (F.relu(lower - temp_means) + F.relu(temp_means - upper)).mean()


def spectral_physics_loss(x_recon, rpm, accel_chs, window_size=1024, fs=12000):
    """
    [Physics] Vibration energy should concentrate at shaft harmonics + bearing
    fault frequencies, not arbitrary frequencies.
    References: [2] Xu et al. (2024) — characteristic frequencies as physical labels;
                [3] Jeong et al. (2024) — order analysis PI loss in BiVi-GAN.
    Optimized: compute every N batches; use batched FFT.
    """
    f_r = rpm / 60.0  # shaft rotation frequency (Hz)
    freqs = torch.fft.rfftfreq(window_size, 1/fs).to(x_recon.device)

    spec = torch.fft.rfft(x_recon[:, :, accel_chs], dim=1).abs().mean(dim=(0, 2))

    # Build physical frequency mask
    phys_mask = torch.zeros_like(spec)
    df = fs / window_size

    # Shaft harmonics (k * f_r ± 3 bins)
    for k in range(1, 21):
        f_t = k * f_r
        if f_t > fs/2: break
        idx = int(round(f_t / df))
        lo, hi = max(0, idx-3), min(len(phys_mask), idx+4)
        phys_mask[lo:hi] = 1.0

    # Bearing fault frequencies [2]: BPFO≈3.6fr, BPFI≈5.4fr, BSF≈2.3fr
    for ratio in [3.6, 5.4, 2.3]:
        f_t = ratio * f_r
        if f_t < fs/2:
            idx = int(round(f_t / df))
            lo, hi = max(0, idx-2), min(len(phys_mask), idx+3)
            phys_mask[lo:hi] = 1.0

    total = spec.sum() + 1e-8
    phys_energy = (spec * phys_mask).sum()
    return 1.0 - phys_energy / total


# ── Training ─────────────────────────────────────────────────
def compute_physics_losses(recon, rpm, kw, lambda_thermal, lambda_spectral):
    """Compute all physics losses. [1] Raissi PINN framework."""
    l_th = thermal_equilibrium_loss(recon, kw)
    # Only compute spectral loss periodically for speed
    accel_chs = list(range(0, 18)) + list(range(29, 44))
    l_sp = spectral_physics_loss(recon, rpm, accel_chs)
    return lambda_thermal * l_th + lambda_spectral * l_sp


def train_physics_ae(model, train_loader, val_loader, exp_name,
                     lambda_thermal=0.1, lambda_spectral=0.05, epochs=50):
    model = model.to(device)
    opt = torch.optim.Adam(model.parameters(), lr=1e-3)
    sched = torch.optim.lr_scheduler.ReduceLROnPlateau(opt, patience=5, factor=0.5)
    rpm, kw = COND_PARAMS.get(exp_name, (900, 37))

    best_val, best_state, pat = float('inf'), None, 0
    pbar = tqdm(range(epochs), desc=f'  Train[{exp_name}]', unit='ep', leave=False)

    for ep in pbar:
        model.train()
        for i, (X_b, _) in enumerate(train_loader):
            X_b = X_b.to(device)
            opt.zero_grad()
            recon = model(X_b)

            l_data = F.mse_loss(recon, X_b)

            # Compute physics loss every 5 batches for speed
            if i % 5 == 0:
                l_phys = compute_physics_losses(recon, rpm, kw, lambda_thermal, lambda_spectral)
            else:
                l_phys = torch.tensor(0.0, device=device)

            (l_data + l_phys).backward(); opt.step()

        # Validation
        model.eval()
        val_errs = []
        with torch.no_grad():
            for X_b, _ in val_loader:
                recon = model(X_b.to(device))
                val_errs.extend(F.mse_loss(recon, X_b.to(device), reduction='none')
                                .mean(dim=(1,2)).cpu().numpy())
        v_loss = np.mean(val_errs); sched.step(v_loss)

        if v_loss < best_val:
            best_val = v_loss; best_state = {k: v.cpu().clone() for k, v in model.state_dict().items()}; pat = 0
        else:
            pat += 1
        pbar.set_postfix({'val': f'{v_loss:.3f}', 'best': f'{best_val:.3f}', 'pat': pat})
        if pat >= 10: break

    model.load_state_dict(best_state)
    return model


@torch.no_grad()
def compute_errors(model, loader):
    model.eval(); errs, labels = [], []
    for X_b, y_b in loader:
        recon = model(X_b.to(device))
        errs.extend(F.mse_loss(recon, X_b.to(device), reduction='none').mean(dim=(1,2)).cpu().numpy())
        labels.extend(y_b.numpy())
    return np.array(errs), np.array(labels)


def evaluate(model, val_loader, test_loader):
    from sklearn.metrics import accuracy_score, f1_score, roc_auc_score, confusion_matrix
    v_errs, _ = compute_errors(model, val_loader)
    t_errs, t_labels = compute_errors(model, test_loader)
    y_true = (t_labels > 0).astype(int)
    th = v_errs.mean() + 3 * v_errs.std()
    y_pred = (t_errs > th).astype(int)
    cm = confusion_matrix(y_true, y_pred)
    try: auc = roc_auc_score(y_true, t_errs)
    except: auc = 0.0
    return {'accuracy': accuracy_score(y_true, y_pred),
            'f1': f1_score(y_true, y_pred, zero_division=0),
            'fpr': float(cm[0,1]/max(1,cm[0].sum())),
            'fnr': float(cm[1,0]/max(1,cm[1].sum())),
            'auc': auc, 'threshold': float(th)}


def run_experiment(exp_name, lambda_thermal=0.1, lambda_spectral=0.05):
    data = np.load(os.path.join(M, 'dataset', 'processed', f'{exp_name}.npz'))
    WS = int(data['window_size']); nf = data['X_train'].shape[1]
    Xh = data['X_train'][data['y_train']==0]; Xvh = data['X_val'][data['y_val']==0]
    tr = SlidingWindowDataset(Xh, data['y_train'][data['y_train']==0], [(0,len(Xh))], WS, STRIDE)
    v  = SlidingWindowDataset(Xvh, data['y_val'][data['y_val']==0], [(0,len(Xvh))], WS, STRIDE)
    te = SlidingWindowDataset(data['X_test'], data['y_test'], data['test_boundaries'], WS, STRIDE)

    model = CNNAutoEncoder(nf).to(device)
    t0 = time.time()
    model = train_physics_ae(model, DataLoader(tr, 32, True), DataLoader(v, 32, False),
                             exp_name, lambda_thermal, lambda_spectral, epochs=50)
    dur = time.time() - t0
    m = evaluate(model, DataLoader(v, 32, False), DataLoader(te, 32, False))
    m['experiment'] = exp_name; m['duration_s'] = dur
    m['lambda_thermal'] = lambda_thermal; m['lambda_spectral'] = lambda_spectral
    return m


# ── Main ────────────────────────────────────────────────────
EXPS = ['e1','e2','e3','e4','e5',
        'g1to2','g1to3','g1to4','g2to1','g2to3','g2to4',
        'g3to1','g3to2','g3to4','g4to1','g4to2','g4to3']

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--exp', type=str, default='e1')
    parser.add_argument('--lambda_thermal', type=float, default=0.1)
    parser.add_argument('--lambda_spectral', type=float, default=0.05)
    parser.add_argument('--ablation', action='store_true')
    args = parser.parse_args()

    if args.ablation:
        print('=== LAMBDA ABLATION [1] Raissi et al. (2019): PINN sensitivity ===')
        lambdas = [(0.0, 0.0), (0.01, 0.0), (0.1, 0.0), (0.1, 0.01),
                   (0.1, 0.05), (0.5, 0.05), (1.0, 0.1)]
        exps = ['e1', 'g1to2']
    else:
        lambdas = [(args.lambda_thermal, args.lambda_spectral)]
        exps = EXPS if args.exp == 'all' else [args.exp]

    all_results = []
    for lt, ls in lambdas:
        for exp in tqdm(exps, desc=f'λ=({lt:.2f},{ls:.2f})'):
            try:
                m = run_experiment(exp, lt, ls)
                all_results.append(m)
                tag = 'Same' if exp.startswith('e') else 'Cross'
                print(f'  [{tag}] {exp}: FPR={m["fpr"]:.4f} F1={m["f1"]:.4f} AUC={m["auc"]:.4f} ({m["duration_s"]:.0f}s)')
            except Exception as e:
                print(f'  [FAIL] {exp}: {e}')
                import traceback; traceback.print_exc()

    if all_results:
        df = pd.DataFrame(all_results)
        df.to_csv(os.path.join(OUT, 'physics_ae_results.csv'), index=False)
        print(f'\nSaved: physics_ae_results.csv ({len(df)} rows)')

        for lt, ls in lambdas:
            sub = df[(df['lambda_thermal']==lt)&(df['lambda_spectral']==ls)]
            if len(sub)==0: continue
            same = sub[sub['experiment'].str.startswith('e')]
            cross = sub[~sub['experiment'].str.startswith('e')]
            s_fpr = same['fpr'].mean() if len(same) else float('nan')
            c_fpr = cross['fpr'].mean() if len(cross) else float('nan')
            c_f1  = cross['f1'].mean() if len(cross) else float('nan')
            print(f'  λ=({lt:.2f},{ls:.2f})  same_FPR={s_fpr:.4f}  cross_FPR={c_fpr:.4f}  cross_F1={c_f1:.4f}')

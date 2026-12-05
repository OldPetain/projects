"""Classical anomaly detection baselines for cross-condition fault detection.
Implements: Isolation Forest, OC-SVM, PCA Reconstruction, 3-Sigma (Statistical)

Usage:
  python run_baselines.py                    # Run all baselines on all 17 experiments
  python run_baselines.py --method IsoForest # Run single method
  python run_baselines.py --method 3-sigma --experiment g1to2
"""
import os, sys, argparse, time, glob
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.svm import OneClassSVM
from sklearn.decomposition import PCA
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, confusion_matrix

# Paths
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
CODE_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, '..'))
sys.path.insert(0, CODE_DIR)
from sliding_window_dataset import SlidingWindowDataset

DATASET_DIR = os.path.join(CODE_DIR, '..', '..', 'dataset', 'processed')
RESULTS_DIR = os.path.join(CODE_DIR, '..', 'results')
os.makedirs(RESULTS_DIR, exist_ok=True)

WINDOW = 1024
STRIDE = 15
K = 3  # 3-sigma multiplier

# ── All 17 experiments ──
ALL_EXPERIMENTS = [
    'e1','e2','e3','e4','e5',
    'g1to2','g1to3','g1to4','g2to1','g2to3','g2to4',
    'g3to1','g3to2','g3to4','g4to1','g4to2','g4to3'
]


def load_experiment(exp_name):
    """Load an experiment NPZ file and return train/val/test datasets."""
    fp = os.path.join(DATASET_DIR, f'{exp_name}.npz')
    if not os.path.exists(fp):
        raise FileNotFoundError(f'Dataset not found: {fp}')

    data = np.load(fp, allow_pickle=True)
    ws = int(data['window_size'])

    # Train: healthy only
    Xh = data['X_train'][data['y_train'] == 0]
    yh = data['y_train'][data['y_train'] == 0]
    tr = SlidingWindowDataset(Xh, yh, [(0, len(Xh))], ws, STRIDE)

    # Val: healthy only
    Xvh = data['X_val'][data['y_val'] == 0]
    yvh = data['y_val'][data['y_val'] == 0]
    va = SlidingWindowDataset(Xvh, yvh, [(0, len(Xvh))], ws, STRIDE)

    # Test: all labels
    te = SlidingWindowDataset(
        data['X_test'], data['y_test'], data['test_boundaries'], ws, STRIDE
    )
    return tr, va, te


def get_flat_data(dataset):
    """Convert SlidingWindowDataset to flat (N, D) numpy array for classical methods."""
    X_list, y_list = [], []
    for Xw, yw in dataset:
        # Xw shape: (window_size, channels) -> flatten to (window_size * channels,)
        X_list.append(Xw.numpy().reshape(Xw.shape[0], -1))
        y_list.append(yw.item() if hasattr(yw, 'item') else yw)
    X_flat = np.concatenate(X_list, axis=0)
    y_flat = np.array(y_list)
    return X_flat, y_flat


def evaluate(y_true, y_pred, exp_name, method_name):
    """Compute metrics and return dict."""
    y_true_bin = (y_true > 0).astype(int)
    cm = confusion_matrix(y_true_bin, y_pred)
    tn, fp = cm[0, 0], cm[0, 1]
    fn = cm[1, 0] if cm.shape[0] > 1 else 0
    tp = cm[1, 1] if cm.shape[0] > 1 else 0

    fpr = fp / max(1, tn + fp)
    fnr = fn / max(1, fn + tp)
    f1 = f1_score(y_true_bin, y_pred, zero_division=0)

    return {
        'model': method_name,
        'experiment': exp_name,
        'accuracy': accuracy_score(y_true_bin, y_pred),
        'precision': precision_score(y_true_bin, y_pred, zero_division=0),
        'recall': recall_score(y_true_bin, y_pred, zero_division=0),
        'f1': f1,
        'auc': 0.0,
        'fpr': fpr,
        'fnr': fnr,
    }


def run_isolation_forest(tr, va, te, exp_name):
    """Isolation Forest baseline."""
    print(f'  [IsoForest] {exp_name}...', end=' ')
    X_tr, _ = get_flat_data(tr)
    X_va, y_va = get_flat_data(va)
    X_te, y_te = get_flat_data(te)

    # Train
    clf = IsolationForest(contamination='auto', random_state=42, n_jobs=-1)
    clf.fit(X_tr)

    # Predict (IsoForest: -1=anomaly, 1=normal)
    va_scores = -clf.decision_function(X_va)
    th = va_scores.mean() + K * va_scores.std()

    te_scores = -clf.decision_function(X_te)
    y_pred = (te_scores > th).astype(int)

    result = evaluate(y_te, y_pred, exp_name, 'IsoForest')
    print(f'F1={result["f1"]:.4f} FPR={result["fpr"]:.4f}')
    return result


def run_oc_svm(tr, va, te, exp_name):
    """One-Class SVM baseline."""
    print(f'  [OC-SVM] {exp_name}...', end=' ')
    X_tr, _ = get_flat_data(tr)
    X_va, y_va = get_flat_data(va)
    X_te, y_te = get_flat_data(te)

    # Use a subset for OC-SVM (it's slow on large data)
    n_max = min(5000, len(X_tr))
    idx = np.random.RandomState(42).choice(len(X_tr), n_max, replace=False)
    clf = OneClassSVM(nu=0.1, kernel='rbf', gamma='scale')
    clf.fit(X_tr[idx])

    va_scores = -clf.decision_function(X_va)
    th = va_scores.mean() + K * va_scores.std()

    te_scores = -clf.decision_function(X_te)
    y_pred = (te_scores > th).astype(int)

    result = evaluate(y_te, y_pred, exp_name, 'OC-SVM')
    print(f'F1={result["f1"]:.4f} FPR={result["fpr"]:.4f}')
    return result


def run_pca(tr, va, te, exp_name):
    """PCA reconstruction baseline."""
    print(f'  [PCA] {exp_name}...', end=' ')
    X_tr, _ = get_flat_data(tr)
    X_va, y_va = get_flat_data(va)
    X_te, y_te = get_flat_data(te)

    # Fit PCA on training data (healthy only)
    n_components = min(48, X_tr.shape[1])
    pca = PCA(n_components=n_components)
    pca.fit(X_tr)

    # Reconstruction error
    va_recon = pca.inverse_transform(pca.transform(X_va))
    va_err = np.mean((X_va - va_recon) ** 2, axis=1)
    th = va_err.mean() + K * va_err.std()

    te_recon = pca.inverse_transform(pca.transform(X_te))
    te_err = np.mean((X_te - te_recon) ** 2, axis=1)
    y_pred = (te_err > th).astype(int)

    result = evaluate(y_te, y_pred, exp_name, 'PCA')
    print(f'F1={result["f1"]:.4f} FPR={result["fpr"]:.4f}')
    return result


def run_3sigma(tr, va, te, exp_name):
    """3-sigma statistical baseline (per-channel)."""
    print(f'  [3-sigma] {exp_name}...', end=' ')
    X_te_flat, y_te = get_flat_data(te)
    X_tr_flat, _ = get_flat_data(tr)

    # Per-channel mean/std from training healthy data
    ch_mean = X_tr_flat.mean(axis=0)
    ch_std = X_tr_flat.std(axis=0) + 1e-8

    # Z-score anomaly: any channel exceeding 3σ
    te_z = np.abs((X_te_flat - ch_mean) / ch_std)
    y_pred = (te_z > K).any(axis=1).astype(int)

    result = evaluate(y_te, y_pred, exp_name, '3-sigma')
    print(f'F1={result["f1"]:.4f} FPR={result["fpr"]:.4f}')
    return result


METHODS = {
    'IsoForest': run_isolation_forest,
    'OC-SVM': run_oc_svm,
    'PCA': run_pca,
    '3-sigma': run_3sigma,
}


def main():
    parser = argparse.ArgumentParser(description='Run classical anomaly detection baselines')
    parser.add_argument('--method', type=str, default=None,
                        choices=['IsoForest', 'OC-SVM', 'PCA', '3-sigma'],
                        help='Run single method (default: all)')
    parser.add_argument('--experiment', type=str, default=None,
                        help='Run single experiment (default: all 17)')
    parser.add_argument('--output', type=str, default='baselines_all.csv',
                        help='Output CSV filename')
    args = parser.parse_args()

    methods_to_run = [args.method] if args.method else list(METHODS.keys())
    exps_to_run = [args.experiment] if args.experiment else ALL_EXPERIMENTS

    print(f'Running {len(methods_to_run)} methods × {len(exps_to_run)} experiments')
    print(f'Methods: {methods_to_run}')
    print(f'Window={WINDOW}, Stride={STRIDE}, K={K}')
    print('=' * 60)

    results = []
    for method_name in methods_to_run:
        print(f'\n--- {method_name} ---')
        for exp_name in exps_to_run:
            try:
                tr, va, te = load_experiment(exp_name)
                result = METHODS[method_name](tr, va, te, exp_name)
                results.append(result)
            except FileNotFoundError as e:
                print(f'  SKIP {exp_name}: {e}')
            except Exception as e:
                print(f'  ERROR {exp_name}: {e}')

    # Save
    out_path = os.path.join(RESULTS_DIR, args.output)
    df = pd.DataFrame(results)
    df.to_csv(out_path, index=False)

    # Summary
    print('\n' + '=' * 60)
    print('Summary:')
    for method_name in methods_to_run:
        sub = df[df['model'] == method_name]
        if len(sub) == 0:
            continue
        same = sub[sub['experiment'].str.startswith('e')]
        cross = sub[sub['experiment'].str.startswith('g')]
        print(f'  {method_name:15s}: Same F1={same["f1"].mean():.4f} FPR={same["fpr"].mean():.4f}  |  '
              f'Cross F1={cross["f1"].mean():.4f} FPR={cross["fpr"].mean():.4f}')
    print(f'\nSaved to: {out_path}')


if __name__ == '__main__':
    main()

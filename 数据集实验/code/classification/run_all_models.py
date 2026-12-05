"""
Master script: Run time series classification on ALL 17 datasets for ALL models.

Architecture families:
  循环结构  — LSTM
  卷积结构  — TCN, ModernTCN
  Transformer — Transformer, Informer, Autoformer, PatchTST, iTransformer
  频域分析  — TimesNet, FreRA
  异常检测  — AnomalyTransformer

Datasets (17 total):
  同工况 (5): e1, e2, e3, e4, e5
  跨工况 (12): g1to2, g1to3, g1to4, g2to1, g2to3, g2to4, g3to1, g3to2, g3to4, g4to1, g4to2, g4to3

Usage:
  python run_all_models.py                # Run all models x all datasets
  python run_all_models.py --model TCN    # Run a specific model on all datasets
  python run_all_models.py --force        # Re-run even if already done
  python run_all_models.py --collect      # Only collect existing results
"""
import os; os.environ["KMP_DUPLICATE_LIB_OK"] = "TRUE"
import sys, subprocess, time, argparse, shutil, glob, pandas as pd

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATASET_DIR = os.path.join(BASE_DIR, 'dataset', 'processed')
RESULTS_DIR = os.path.join(BASE_DIR, 'results')

# ── 循环结构 ──
RNN = {
    'LSTM': {'dir': 'classic_baseline/LSTM'},
}

# ── 卷积结构 ──
CNN = {
    'TCN':        {'dir': 'classic_baseline/TCN-master'},
    'ModernTCN':  {'dir': 'ModernTCN-main'},
}

# ── Transformer 及其变体 ──
TRANSFORMER = {
    'Transformer':  {'dir': 'classic_baseline/Transformer'},
    'Informer':     {'dir': 'classic_baseline/Informer2020-main'},
    'Autoformer':   {'dir': 'classic_baseline/Autoformer-main'},
    'PatchTST':     {'dir': 'PatchTST-main'},
    'iTransformer': {'dir': 'iTransformer-main'},
}

# ── 频域分析 ──
FREQ = {
    'TimesNet': {'dir': 'TimesNet-main'},
    'FreRA':    {'dir': 'FreRA-main'},
}

# ── 异常检测 ──
ANOMALY = {
    'AnomalyTransformer': {'dir': 'Anomaly-Transformer-main'},
}

MODELS = {}
MODELS.update(RNN)
MODELS.update(CNN)
MODELS.update(TRANSFORMER)
MODELS.update(FREQ)
MODELS.update(ANOMALY)

CATEGORY_MAP = {
    'LSTM':               '循环结构',
    'TCN':                '卷积结构',
    'ModernTCN':          '卷积结构',
    'Transformer':        'Transformer',
    'Informer':           'Transformer变体',
    'Autoformer':         'Transformer变体',
    'PatchTST':           'Transformer变体',
    'iTransformer':       'Transformer变体',
    'TimesNet':           '频域分析',
    'FreRA':              '频域分析',
    'AnomalyTransformer': '异常检测',
}

SCRIPT = 'run_with_our_data.py'


def discover_datasets():
    """Find all .npz datasets in dataset/processed/ and extract experiment names."""
    npz_files = sorted(glob.glob(os.path.join(DATASET_DIR, '*.npz')))
    datasets = []
    for fp in npz_files:
        name = os.path.splitext(os.path.basename(fp))[0]
        datasets.append((name, fp))
    return datasets


def is_done(model_key, exp_name):
    """Check if a specific model x experiment has been completed."""
    result_file = os.path.join(RESULTS_DIR, model_key, f'{exp_name}.csv')
    per_class_file = os.path.join(RESULTS_DIR, model_key, f'{exp_name}_per_class.csv')
    return os.path.exists(result_file) and os.path.exists(per_class_file)


def run_model_experiment(model_key, info, exp_name, npz_path, force=False):
    """Run a single model on a single dataset."""
    work_dir = os.path.join(BASE_DIR, info['dir'])
    output_dir = os.path.join(RESULTS_DIR, model_key)

    env = os.environ.copy()
    env['DATA_PATH'] = os.path.abspath(npz_path)
    env['OUTPUT_DIR'] = output_dir
    env['EXPERIMENT_NAME'] = exp_name
    env['STRIDE'] = '15'  # ~10K test samples (1024 window, stride=15)
    if force:
        env['FORCE_RUN'] = '1'

    start = time.time()
    result = subprocess.run(['python', SCRIPT], cwd=work_dir,
                            capture_output=False, text=True, env=env)
    elapsed = time.time() - start

    if result.returncode == 0:
        # Save method code alongside results
        os.makedirs(output_dir, exist_ok=True)
        src = os.path.join(work_dir, SCRIPT)
        dst = os.path.join(output_dir, 'method.py')
        shutil.copy(src, dst)
        print(f'  [{model_key}/{exp_name}] completed in {elapsed:.1f}s')
    else:
        print(f'  [{model_key}/{exp_name}] FAILED with code {result.returncode}')

    return result.returncode


def collect_results():
    """Scan all model result dirs for per-experiment CSV files and aggregate."""
    datasets = discover_datasets()
    exp_names = [name for name, _ in datasets]

    all_results = []
    per_class_all = []

    for key in MODELS:
        model_dir = os.path.join(RESULTS_DIR, key)
        if not os.path.isdir(model_dir):
            continue

        for exp_name in exp_names:
            fp = os.path.join(model_dir, f'{exp_name}.csv')
            if os.path.exists(fp):
                df = pd.read_csv(fp)
                df['category'] = CATEGORY_MAP.get(key, '未知')
                df['experiment'] = exp_name
                all_results.append(df)

            pcfp = os.path.join(model_dir, f'{exp_name}_per_class.csv')
            if os.path.exists(pcfp):
                pcdf = pd.read_csv(pcfp)
                pcdf['category'] = CATEGORY_MAP.get(key, '未知')
                pcdf['experiment'] = exp_name
                per_class_all.append(pcdf)

    if all_results:
        combined = pd.concat(all_results, ignore_index=True)
        combined = combined.sort_values(['experiment', 'accuracy'], ascending=[True, False])
        out = os.path.join(RESULTS_DIR, 'all_results.csv')
        combined.to_csv(out, index=False)

        # Pivot: models x experiments accuracy table
        try:
            pivot = combined.pivot_table(
                index='model', columns='experiment', values='accuracy', aggfunc='first'
            )
            pivot['mean'] = pivot.mean(axis=1)
            pivot = pivot.sort_values('mean', ascending=False)
            pivot_out = os.path.join(RESULTS_DIR, 'all_results_pivot.csv')
            pivot.to_csv(pivot_out)
            print(f'\nAccuracy pivot saved to {pivot_out}')
        except Exception as e:
            print(f'  (pivot failed: {e})')

        print(f'\nCombined results ({len(combined)} records, {combined["model"].nunique()} models) saved to {out}')
        print(combined[['experiment', 'category', 'model', 'accuracy', 'precision', 'recall', 'f1']].to_string(index=False))

    if per_class_all:
        pc_combined = pd.concat(per_class_all, ignore_index=True)
        pc_out = os.path.join(RESULTS_DIR, 'all_per_class_results.csv')
        pc_combined.to_csv(pc_out, index=False)
        print(f'\nPer-class results saved to {pc_out}')

    return combined if all_results else None


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--model', type=str, default=None,
                        help=f'Run specific model. Choices: {list(MODELS.keys())}')
    parser.add_argument('--experiment', type=str, default=None,
                        help='Run specific experiment only (e.g., e1, g1to2)')
    parser.add_argument('--run-dir', type=str, default='results',
                        help='Results directory (default: results)')
    parser.add_argument('--collect', action='store_true', default=False)
    parser.add_argument('--force', action='store_true', default=False)
    args = parser.parse_args()

    global RESULTS_DIR
    RESULTS_DIR = os.path.join(BASE_DIR, args.run_dir)

    datasets = discover_datasets()
    print(f'Found {len(datasets)} datasets: {[n for n, _ in datasets]}')
    print(f'Results directory: {RESULTS_DIR}')

    if args.collect:
        collect_results()
        return

    # Filter datasets if requested
    if args.experiment:
        datasets = [(n, p) for n, p in datasets if n == args.experiment]
        if not datasets:
            print(f'Experiment "{args.experiment}" not found.')
            sys.exit(1)

    if args.model:
        key = args.model
        if key not in MODELS:
            print(f'Unknown model: {key}. Choices: {list(MODELS.keys())}')
            sys.exit(1)
        info = MODELS[key]

        total = len(datasets)
        skipped = 0
        for i, (exp_name, npz_path) in enumerate(datasets):
            if is_done(key, exp_name) and not args.force:
                skipped += 1
                continue
            print(f'\n[{key}] [{i+1}/{total}] {exp_name}')
            rc = run_model_experiment(key, info, exp_name, npz_path, force=args.force)
            if rc != 0:
                print(f'WARNING: {key}/{exp_name} failed, continuing...')

        if skipped:
            print(f'\nSkipped {skipped} already-completed experiment(s). Use --force to re-run.')

        print(f'\n{key} complete. Collecting all results...')
        collect_results()
        return

    # Run all models x all datasets
    model_list = list(MODELS.items())
    total_exps = len(model_list) * len(datasets)
    print(f'Models: {list(MODELS.keys())}')
    print(f'Total: {len(model_list)} models x {len(datasets)} datasets = {total_exps} experiments\n')

    completed = 0
    for mi, (key, info) in enumerate(model_list):
        print(f'{"="*60}')
        print(f'[{mi+1}/{len(model_list)}] Model: {key}  ({info["dir"]})')
        print(f'{"="*60}')

        for ei, (exp_name, npz_path) in enumerate(datasets):
            if is_done(key, exp_name) and not args.force:
                completed += 1
                continue
            print(f'  [{key}] [{ei+1}/{len(datasets)}] {exp_name}')
            rc = run_model_experiment(key, info, exp_name, npz_path, force=args.force)
            if rc == 0:
                completed += 1
            else:
                print(f'  WARNING: {key}/{exp_name} failed (rc={rc}), continuing...')

        # Incremental collect after each model finishes
        collect_results()

    if completed < total_exps:
        print(f'\nCompleted {completed}/{total_exps} experiments.')


if __name__ == '__main__':
    main()

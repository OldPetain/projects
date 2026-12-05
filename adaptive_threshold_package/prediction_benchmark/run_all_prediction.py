"""Run prediction-based anomaly detection benchmark.
LSTM Autoencoder: train on healthy data, detect faults via reconstruction error threshold.

Usage:
  python run_all_prediction.py                    # Run all experiments
  python run_all_prediction.py --model LSTM_Autoencoder
  python run_all_prediction.py --force
  python run_all_prediction.py --collect
"""
import os; os.environ["KMP_DUPLICATE_LIB_OK"] = "TRUE"

import os, sys, subprocess, time, argparse, glob, pandas as pd

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
METHODS_DIR = os.path.abspath(os.path.join(BASE_DIR, '..'))
DATASET_DIR = os.path.join(METHODS_DIR, 'dataset', 'processed')
RESULTS_DIR = os.path.join(METHODS_DIR, 'results_prediction')

MODELS = {
    'LSTM_Autoencoder': {'script': 'lstm_autoencoder.py'},
    'CNN_Autoencoder': {'script': 'cnn_autoencoder.py'},
    'Transformer_Autoencoder': {'script': 'transformer_autoencoder.py'},
}


def discover_datasets():
    npz_files = sorted(glob.glob(os.path.join(DATASET_DIR, '*.npz')))
    datasets = []
    for fp in npz_files:
        name = os.path.splitext(os.path.basename(fp))[0]
        datasets.append((name, fp))
    return datasets


def is_done(model_key, exp_name):
    result_file = os.path.join(RESULTS_DIR, model_key, f'{exp_name}.csv')
    per_class_file = os.path.join(RESULTS_DIR, model_key, f'{exp_name}_per_class.csv')
    return os.path.exists(result_file) and os.path.exists(per_class_file)


def run_experiment(model_key, model_info, exp_name, npz_path, force=False):
    script = model_info['script']
    work_dir = BASE_DIR
    output_dir = os.path.join(RESULTS_DIR, model_key)

    env = os.environ.copy()
    env['DATA_PATH'] = os.path.abspath(npz_path)
    env['OUTPUT_DIR'] = output_dir
    env['EXPERIMENT_NAME'] = exp_name
    env['STRIDE'] = '15'
    if force:
        env['FORCE_RUN'] = '1'

    start = time.time()
    result = subprocess.run(['python', script], cwd=work_dir,
                            capture_output=False, text=True, env=env)
    elapsed = time.time() - start

    if result.returncode == 0:
        print(f'  [{model_key}/{exp_name}] completed in {elapsed:.1f}s')
    else:
        print(f'  [{model_key}/{exp_name}] FAILED with code {result.returncode}')
    return result.returncode


def collect_results():
    datasets = discover_datasets()
    exp_names = [n for n, _ in datasets]

    all_results = []
    for key in MODELS:
        model_dir = os.path.join(RESULTS_DIR, key)
        if not os.path.isdir(model_dir):
            continue
        for exp_name in exp_names:
            fp = os.path.join(model_dir, f'{exp_name}.csv')
            if os.path.exists(fp):
                df = pd.read_csv(fp)
                df['experiment'] = exp_name
                all_results.append(df)

    if all_results:
        combined = pd.concat(all_results, ignore_index=True)
        combined = combined.sort_values('accuracy', ascending=False)
        out = os.path.join(RESULTS_DIR, 'all_results.csv')
        combined.to_csv(out, index=False)
        print(f'\nResults ({len(combined)} records) saved to {out}')

        # Pivot
        pivot = combined.pivot_table(index='model', columns='experiment', values='accuracy')
        pivot['mean'] = pivot.mean(axis=1)
        pivot = pivot.sort_values('mean', ascending=False)
        pivot_out = os.path.join(RESULTS_DIR, 'all_results_pivot.csv')
        pivot.to_csv(pivot_out)
        print(f'Pivot saved to {pivot_out}')
        print(pivot.to_string())
        return combined
    return None


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--model', type=str, default=None)
    parser.add_argument('--experiment', type=str, default=None)
    parser.add_argument('--collect', action='store_true', default=False)
    parser.add_argument('--force', action='store_true', default=False)
    args = parser.parse_args()

    datasets = discover_datasets()
    print(f'Found {len(datasets)} datasets: {[n for n, _ in datasets]}')
    print(f'Results directory: {RESULTS_DIR}')

    if args.collect:
        collect_results()
        return

    if args.experiment:
        datasets = [(n, p) for n, p in datasets if n == args.experiment]

    model_list = list(MODELS.items())
    if args.model:
        if args.model not in MODELS:
            print(f'Unknown model: {args.model}')
            sys.exit(1)
        model_list = [(args.model, MODELS[args.model])]

    total = len(model_list) * len(datasets)
    print(f'Models: {list(MODELS.keys())}')
    print(f'Total: {len(model_list)} models x {len(datasets)} datasets = {total} experiments\n')

    completed = 0
    for mi, (key, info) in enumerate(model_list):
        print(f'{"="*60}')
        print(f'[{mi+1}/{len(model_list)}] Model: {key}')
        print(f'{"="*60}')

        for ei, (exp_name, npz_path) in enumerate(datasets):
            if is_done(key, exp_name) and not args.force:
                completed += 1
                continue
            print(f'  [{key}] [{ei+1}/{len(datasets)}] {exp_name}')
            rc = run_experiment(key, info, exp_name, npz_path, force=args.force)
            if rc == 0:
                completed += 1
            else:
                print(f'  WARNING: {key}/{exp_name} failed (rc={rc}), continuing...')

        collect_results()

    if completed < total:
        print(f'\nCompleted {completed}/{total} experiments.')


if __name__ == '__main__':
    main()

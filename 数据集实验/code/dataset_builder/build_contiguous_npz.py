"""Generate contiguous-format npz files from original CSV data.
Replaces windowed npz files with un-windowed normalized signals
so dynamic windowing can be applied at data-load time.

Handles feature mismatches across files (e.g., e5 where csv15 has 31 ch but others have 48).

Usage: python scripts/build_contiguous_npz.py
"""
from __future__ import annotations

import json, os, sys
from pathlib import Path
import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
TIME_SPLIT_DIR = ROOT / "data" / "Time_split"
OUTPUT_DIR = ROOT / "methods" / "dataset" / "processed"

HEADER_ROWS = 2


def get_channel_names(path: Path) -> list[str]:
    """Read the feature (channel) names from a CSV header."""
    with path.open(encoding="utf-8", errors="replace") as f:
        next(f)  # skip first header row
        return f.readline().rstrip("\n").split(",")[1:]


def read_feature_matrix(path: Path, columns: list[str] | None = None) -> np.ndarray:
    """Read CSV, optionally selecting specific columns by name."""
    if columns is not None:
        available = get_channel_names(path)
        col_indices = [available.index(c) + 1 for c in columns]  # +1 for time col
        df = pd.read_csv(path, skiprows=HEADER_ROWS, header=None, usecols=col_indices)
    else:
        df = pd.read_csv(path, skiprows=HEADER_ROWS, header=None)
        df = df.iloc[:, 1:]  # drop time column
    values = df.to_numpy(dtype=np.float32, copy=True)
    return np.nan_to_num(values, nan=0.0, posinf=0.0, neginf=0.0)


def main():
    old_metadata_files = sorted(OUTPUT_DIR.glob("*_metadata.json"))
    old_metadata_files = [f for f in old_metadata_files if not f.stem.startswith("Autoformer_")]
    total = len(old_metadata_files)
    print(f"Found {total} experiment metadata files.\n")

    for i, meta_path in enumerate(old_metadata_files):
        npz_name = meta_path.stem.replace("_metadata", "")
        npz_path = OUTPUT_DIR / f"{npz_name}.npz"

        with open(meta_path, "r", encoding="utf-8") as f:
            meta = json.load(f)

        is_cross = "split_files" in meta
        print(f"[{i+1}/{total}] {npz_name}", end="", flush=True)

        if is_cross:
            split_files = meta["split_files"]
        else:
            split_files = {"train": meta["files"], "val": meta["files"], "test": meta["files"]}

        # --- Determine common feature set across ALL files ---
        all_file_paths = []
        for split, files in split_files.items():
            for fname in files:
                all_file_paths.append(TIME_SPLIT_DIR / split / fname)

        # Check if all files have the same features
        all_channels = [get_channel_names(p) for p in all_file_paths]
        if len(set(tuple(c) for c in all_channels)) == 1:
            common_channels = None  # all same, read all
        else:
            # Use intersection of all channel sets
            common = set(all_channels[0])
            for ch in all_channels[1:]:
                common &= set(ch)
            common_channels = sorted(common, key=lambda x: all_channels[0].index(x))
            n_feat = len(common_channels)
            print(f" (common_feats={n_feat})", end="", flush=True)

        # --- Compute z-score from training files ---
        train_matrices = []
        for fname in split_files["train"]:
            train_matrices.append(read_feature_matrix(TIME_SPLIT_DIR / "train" / fname, common_channels))
        train_concat = np.concatenate(train_matrices, axis=0)
        mean = train_concat.mean(axis=0, dtype=np.float64).astype(np.float32)
        std = train_concat.std(axis=0, dtype=np.float64).astype(np.float32)
        std[std < 1e-6] = 1.0

        arrays = {}
        all_label_names = {}
        for split in ["train", "val", "test"]:
            x_parts, y_parts, boundaries = [], [], []
            offset = 0
            for fname, info in split_files[split].items():
                label = info["label"]
                all_label_names[label] = info.get("fault", str(label))
                values = read_feature_matrix(TIME_SPLIT_DIR / split / fname, common_channels)
                values = (values - mean) / std
                n_rows = values.shape[0]
                x_parts.append(values)
                y_parts.append(np.full((n_rows,), label, dtype=np.int64))
                boundaries.append((offset, offset + n_rows))
                offset += n_rows

            arrays[f"X_{split}"] = np.concatenate(x_parts, axis=0)
            arrays[f"y_{split}"] = np.concatenate(y_parts, axis=0)
            arrays[f"{split}_boundaries"] = np.array(boundaries, dtype=np.int64)

        lbl_arr = np.array([all_label_names[k] for k in sorted(all_label_names)])

        np.savez_compressed(
            npz_path,
            X_train=arrays["X_train"], y_train=arrays["y_train"],
            train_boundaries=arrays["train_boundaries"],
            X_val=arrays["X_val"], y_val=arrays["y_val"],
            val_boundaries=arrays["val_boundaries"],
            X_test=arrays["X_test"], y_test=arrays["y_test"],
            test_boundaries=arrays["test_boundaries"],
            label_names=lbl_arr,
            window_size=np.int32(1024),
        )

        sizes = f"train={arrays['X_train'].shape[0]}, val={arrays['X_val'].shape[0]}, test={arrays['X_test'].shape[0]}"
        sz_mb = os.path.getsize(npz_path) / (1024 * 1024)
        print(f" -> {sizes}, {sz_mb:.0f} MB")

    print(f"\nDone. All {total} datasets converted to contiguous format.")


if __name__ == "__main__":
    main()

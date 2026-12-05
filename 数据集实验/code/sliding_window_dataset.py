"""Dynamic windowing Dataset for time series classification.
Stores contiguous (un-windowed) normalized signals in npz files,
creates sliding windows on-the-fly with configurable stride.
"""
import numpy as np
import torch
from torch.utils.data import Dataset


class SlidingWindowDataset(Dataset):
    """Creates sliding windows from contiguous time series data at access time.

    Args:
        X_contiguous: (N_total, n_channels) — concatenated contiguous signal
        y_contiguous: (N_total,) — labels aligned with X_contiguous
        file_boundaries: list of (start, end) row indices for each original file
                         used to avoid cross-file windows
        window_size: window length (default 1024)
        stride: stride between consecutive windows (default 15 → ~10K test samples)
    """

    def __init__(self, X_contiguous, y_contiguous, file_boundaries,
                 window_size=1024, stride=15):
        self.X = X_contiguous
        self.y = y_contiguous
        self.window_size = window_size
        self.stride = stride

        # Pre-compute: (start_idx, label) for each valid window
        self.windows = []
        for start_row, end_row in file_boundaries:
            n_windows = (end_row - start_row - window_size) // stride + 1
            label = y_contiguous[start_row]  # all rows in this file have same label
            for w in range(n_windows):
                self.windows.append((start_row + w * stride, label))

    def __len__(self):
        return len(self.windows)

    def __getitem__(self, idx):
        start, label = self.windows[idx]
        x = torch.tensor(self.X[start:start + self.window_size], dtype=torch.float32)
        return x, torch.tensor(label, dtype=torch.long)

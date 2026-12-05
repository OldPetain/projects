from __future__ import annotations

import csv
import re
import shutil
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
ORIGINAL_DIR = ROOT / "data" / "Original"
OUTPUT_DIR = ROOT / "data" / "Time_split"
SPLITS = ("train", "val", "test")
HEADER_LINES = 2


def natural_key(path: Path) -> tuple[str, int]:
    match = re.search(r"(\d+)", path.stem)
    return (re.sub(r"\d+", "", path.stem), int(match.group(1)) if match else -1)


def count_lines(path: Path) -> int:
    total = 0
    last_byte = b""
    with path.open("rb") as handle:
        while True:
            chunk = handle.read(1024 * 1024)
            if not chunk:
                break
            total += chunk.count(b"\n")
            last_byte = chunk[-1:]
    if last_byte and last_byte != b"\n":
        total += 1
    return total


def split_file(path: Path) -> dict[str, int | str]:
    total_lines = count_lines(path)
    if total_lines < HEADER_LINES:
        raise ValueError(f"{path} has fewer than {HEADER_LINES} header lines")

    sample_rows = total_lines - HEADER_LINES
    train_rows = int(sample_rows * 0.6)
    val_rows = int(sample_rows * 0.2)
    test_rows = sample_rows - train_rows - val_rows

    output_paths = {split: OUTPUT_DIR / split / path.name for split in SPLITS}
    for output_path in output_paths.values():
        output_path.parent.mkdir(parents=True, exist_ok=True)

    with path.open("rb") as source:
        headers = [next(source) for _ in range(HEADER_LINES)]
        with (
            output_paths["train"].open("wb") as train_file,
            output_paths["val"].open("wb") as val_file,
            output_paths["test"].open("wb") as test_file,
        ):
            writers = {
                "train": train_file,
                "val": val_file,
                "test": test_file,
            }
            for output in writers.values():
                output.writelines(headers)

            train_end = train_rows
            val_end = train_rows + val_rows
            for row_index, line in enumerate(source):
                if row_index < train_end:
                    writers["train"].write(line)
                elif row_index < val_end:
                    writers["val"].write(line)
                else:
                    writers["test"].write(line)

    return {
        "file": path.name,
        "sample_rows": sample_rows,
        "train_rows": train_rows,
        "val_rows": val_rows,
        "test_rows": test_rows,
        "train_file": str(output_paths["train"].relative_to(ROOT)),
        "val_file": str(output_paths["val"].relative_to(ROOT)),
        "test_file": str(output_paths["test"].relative_to(ROOT)),
    }


def main() -> None:
    if not ORIGINAL_DIR.exists():
        raise FileNotFoundError(f"Missing source directory: {ORIGINAL_DIR}")

    for split in SPLITS:
        (OUTPUT_DIR / split).mkdir(parents=True, exist_ok=True)

    rows = []
    for csv_path in sorted(ORIGINAL_DIR.glob("*.csv"), key=natural_key):
        print(f"Splitting {csv_path.name} ...", flush=True)
        rows.append(split_file(csv_path))

    summary_path = OUTPUT_DIR / "split_summary.csv"
    with summary_path.open("w", newline="", encoding="utf-8-sig") as handle:
        fieldnames = [
            "file",
            "sample_rows",
            "train_rows",
            "val_rows",
            "test_rows",
            "train_file",
            "val_file",
            "test_file",
        ]
        writer = csv.DictWriter(handle, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)

    for extra_file in ORIGINAL_DIR.iterdir():
        if extra_file.is_file() and extra_file.suffix.lower() != ".csv":
            shutil.copy2(extra_file, OUTPUT_DIR / extra_file.name)

    print(f"Done. Wrote summary to {summary_path}", flush=True)


if __name__ == "__main__":
    main()

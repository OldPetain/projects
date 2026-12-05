#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# 将项目的静态前端（../static）复制到 Capacitor 所需的 web 目录（www）

import os
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT.parent / 'static'
DEST = ROOT / 'www'

def copy_tree(src: Path, dest: Path):
    if dest.exists():
        shutil.rmtree(dest)
    shutil.copytree(src, dest)

def main():
    if not SRC.exists():
        print('源目录不存在:', SRC)
        return
    print('复制', SRC, '到', DEST)
    copy_tree(SRC, DEST)
    print('完成。现在你可以运行 `npx cap add android` 并在 Android Studio 中构建 APK。')

if __name__ == '__main__':
    main()

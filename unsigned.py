#!/usr/bin/env python3
# Copyright 2026 OrbaScape
# GPL-3.0, see LICENSE. Derived from signing.py (The Helium Authors).
"""Package the release without code signing (no certificate yet)."""

import argparse
import shutil
from pathlib import Path

from scripts import OUT_DIR, release
from signing import emit


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--arch', choices=('x64', 'arm64'))
    args = parser.parse_args()
    build_outputs = OUT_DIR.resolve()
    seven_zip = Path(shutil.which('7z') or 'C:/Program Files/7-Zip/7z.exe')

    work = release.stage_build(build_outputs, seven_zip, args.arch)
    expected = {'payload': release.inventory(work / 'payload'),
                'portable': release.inventory(work / 'portable'),
                'setup': release.digest(work / 'setup.exe')}

    nsis, mini, portable = release.build_packages(work, build_outputs, seven_zip)
    release.verify_packages(work, seven_zip, nsis, mini, portable, expected)
    emit('artifacts', work / 'artifacts')


if __name__ == '__main__':
    main()

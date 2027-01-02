#!/usr/bin/env python3
# Fabrique orbascape-<version>-linux-x86_64.tar.xz a partir d'une compilation helium-linux. Licence GPL-3.0.
import shutil
import subprocess
import sys
import tarfile
from pathlib import Path

ICI = Path(__file__).resolve().parent
ENVELOPPE = '''#!/bin/sh
export CHROME_VERSION_EXTRA="OrbaScape"
export CHROME_DESKTOP="orbascape.desktop"
CHROME_WRAPPER="$(readlink -f "$0")"
HERE="$(dirname "$CHROME_WRAPPER")"
export CHROME_WRAPPER
export LD_LIBRARY_PATH="$HERE:$HERE/lib${LD_LIBRARY_PATH:+:${LD_LIBRARY_PATH}}"
exec "$HERE/orbascape" "$@"
'''


def main():
    racine = Path(sys.argv[1]).resolve()
    sortie = racine / 'build' / 'release'
    build = racine / 'build' / 'src' / 'out' / 'Default'
    version = subprocess.run([sys.executable, str(racine / 'helium-chromium/utils/helium_version.py'), '--tree',
                              str(racine / 'helium-chromium'), '--platform-tree', str(racine), '--print'],
                             check=True, capture_output=True, text=True).stdout.strip()
    d = sortie / 'racine'
    shutil.rmtree(d, ignore_errors=True)
    appli = d / 'usr/lib/orbascape'
    (appli / 'locales').mkdir(parents=True)
    for nom in (racine / 'package/runtime-files.txt').read_text().split():
        if nom == 'chromedriver':
            continue
        cible = appli / ('orbascape' if nom == 'helium' else nom)
        if (build / nom).is_dir():
            shutil.copytree(build / nom, cible)
        else:
            shutil.copy2(build / nom, cible)
    for pak in (build / 'locales').glob('*.pak'):
        shutil.copy2(pak, appli / 'locales')
    for f in appli.rglob('*'):
        if f.is_file() and f.open('rb').read(4) == b'\x7fELF':
            subprocess.run(['strip', '--strip-unneeded', str(f)], check=True)
    (appli / 'orbascape-wrapper').write_text(ENVELOPPE, encoding='utf-8', newline='\n')
    (appli / 'orbascape-wrapper').chmod(0o755)

    (d / 'usr/bin').mkdir(parents=True)
    (d / 'usr/bin/orbascape').symlink_to('../lib/orbascape/orbascape-wrapper')
    entree = (racine / 'package/helium.desktop').read_text(encoding='utf-8')
    for ancien, nouveau in (('Exec=helium', 'Exec=orbascape'), ('Icon=helium', 'Icon=orbascape'),
                            ('Name=Helium', 'Name=OrbaScape'), ('StartupWMClass=helium', 'StartupWMClass=orbascape')):
        entree = entree.replace(ancien, nouveau)
    (d / 'usr/share/applications').mkdir(parents=True)
    (d / 'usr/share/applications/orbascape.desktop').write_text(entree, encoding='utf-8', newline='\n')
    for t in (16, 24, 48, 64, 128, 256):
        dest = d / f'usr/share/icons/hicolor/{t}x{t}/apps'
        dest.mkdir(parents=True)
        shutil.copyfile(ICI.parent / f'orbascape/branding/icones/orbascape-{t}.png', dest / 'orbascape.png')
    licences = d / 'usr/share/licenses/orbascape'
    licences.mkdir(parents=True)
    for nom in ('LICENSE', 'LICENSE.ungoogled_chromium'):
        shutil.copyfile(racine / nom, licences / nom)

    def racine_proprietaire(info):
        info.uid = info.gid = 0
        info.uname = info.gname = 'root'
        return info

    archive = sortie / f'orbascape-{version}-linux-x86_64.tar.xz'
    with tarfile.open(archive, 'w:xz') as tar:
        tar.add(d / 'usr', 'usr', filter=racine_proprietaire)
    shutil.rmtree(d)
    print(archive.name)


if __name__ == '__main__':
    main()

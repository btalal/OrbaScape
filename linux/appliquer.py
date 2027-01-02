#!/usr/bin/env python3
# Applique la couche OrbaScape a un arbre prepare par helium-linux. Licence GPL-3.0.
import subprocess
import sys
from pathlib import Path

ICI = Path(__file__).resolve().parent


def main():
    racine = Path(sys.argv[1]).resolve()        # depot helium-linux
    helium = racine / 'helium-chromium'
    arbre = racine / 'build' / 'src'
    temoin = arbre / '.orbascape.stamp'
    if temoin.exists():
        return
    sys.path.insert(0, str(ICI.parent / 'orbascape'))
    sys.path.insert(0, str(helium / 'utils'))
    import overlay

    def ressources():
        res = helium / 'resources'
        for script, args in (('generate_resources.py', [res / 'generate_resources.txt', res]),
                             ('replace_resources.py', [res / 'helium_resources.txt', res, arbre])):
            subprocess.run([sys.executable, str(helium / 'utils' / script), *map(str, args)], check=True)

    overlay.apply(arbre, helium, ressources)
    # Profil dans ~/.config/orbascape (Helium : ~/.config/net.imput.helium).
    overlay.edit(arbre, 'chrome/common/chrome_paths_linux.cc', '"net.imput.helium"', '"orbascape"')
    temoin.touch()


# Indispensable : la substitution des noms relance ce module dans ses sous-processus.
if __name__ == '__main__':
    main()

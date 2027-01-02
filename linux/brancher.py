#!/usr/bin/env python3
# Ajoute l'etape OrbaScape au script de compilation de helium-linux. L'ancre doit exister. Licence GPL-3.0.
from pathlib import Path

script = Path('.github/scripts/build.sh')
texte = script.read_text(encoding='utf-8')
ancre = '    helium_resources\n'
if ancre not in texte:
    raise SystemExit('OrbaScape : ancre introuvable dans ' + str(script))
texte = texte.replace(ancre, ancre + '    python3 /repo/_orbascape/linux/appliquer.py /repo\n', 1)
script.write_text(texte, encoding='utf-8', newline='\n')

"""Assemble le Correcteur Orba (essai) à partir des sources officielles. Usage : python construire.py
Grammalecte 2.3.0 (© Olivier R., GPL-3.0+) et harper.js 3.2.0 (Apache-2.0) sont copiés sans modification."""
import base64, json, pathlib, shutil

ici = pathlib.Path(__file__).resolve().parent
source = ici / 'vendor' / 'grammalecte-2.3.0'
out = ici.parent / 'orbascape' / 'orbacorrecteur'

# Les textes de licence déjà présents dans la sortie sont conservés.
shutil.copytree(ici / 'src', out, dirs_exist_ok=True)
shutil.copytree(source / 'grammalecte', out / 'grammalecte', dirs_exist_ok=True)
shutil.copy(source / 'gce_worker.js', out / 'gce_worker.js')
harper = ici / 'vendor' / 'harper-3.2.0' / 'package' / 'dist'
(out / 'harper').mkdir(exist_ok=True)
for f in ('index.js', 'binary.js', 'harper_wasm_bg.wasm', *(p.name for p in harper.glob('BinaryModule-*.js'))):
    shutil.copy(harper / f, out / 'harper' / f)
# Thème Orba : halo diffus de 20 anneaux.
halo = ','.join(f'0 0 0 {i / 2:g}px rgba(0,229,255,{0.085 * (1 - (i - 1) / 20) ** 2:.3f})' for i in range(1, 21))
for f in ('popup.css', 'page.js'):
    (out / f).write_text((out / f).read_text(encoding='utf-8').replace('HALO', halo), encoding='utf-8', newline='\n')
# Police de la bulle : embarquée dans un script, donc aucun fichier visible par les sites.
faces = ''.join(f"        ['{p}', '{base64.b64encode((out / 'orba' / f'montserrat-{f}.ttf').read_bytes()).decode()}'],\n"
                for p, f in (('400 500', 500), ('600 800', 600)))
(out / 'police.js').write_text("""'use strict';
let orbaPoliceAjoutee = false;
const orbaPolice = () => {
    if (orbaPoliceAjoutee) return;
    orbaPoliceAjoutee = true;
    for (const [weight, data] of [
""" + faces + """    ]) {
        document.fonts.add(new FontFace('Orba Montserrat', Uint8Array.from(atob(data), c => c.charCodeAt(0)), { weight }));
    }
};
""", encoding='utf-8', newline='\n')
print('Correcteur Orba construit :', json.loads((out / 'manifest.json').read_text(encoding='utf-8'))['version'])

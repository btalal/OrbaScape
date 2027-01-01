"""OrbaPass-Browser : version dérivée de KeePassXC-Browser (GPL-3.0), reconstruite à partir de la source officielle.
Toutes les modifications sont dans ce script. Usage : python construire.py"""
import base64, json, pathlib, re, shutil

ici = pathlib.Path(__file__).resolve().parent
source = ici / 'vendor' / 'keepassxc-browser-1.10.5.1'
assets = ici / 'assets'
out = ici.parent / 'orbascape' / 'orbapass'
VERSION = '0.4.1'

shutil.rmtree(out, ignore_errors=True)
shutil.copytree(source, out)

def lire(p): return (out / p).read_text(encoding='utf-8')
def ecrire(p, s): (out / p).write_text(s, encoding='utf-8', newline='\n')
def remplacer(p, avant, apres):
    s = lire(p)
    if avant not in s: raise SystemExit(f'{p} : texte introuvable : {avant}')
    ecrire(p, s.replace(avant, apres))

# --- identité ---
m = json.loads(lire('manifest.json'))
m.update(name='OrbaPass-Browser', version=VERSION, version_name=f'{VERSION} (KeePassXC-Browser 1.10.5.1)',
         author='Orba Tech, d’après KeePassXC Team', key=(ici / 'cle-publique.txt').read_text().strip())
m['icons'] = {str(s): f'icons/orba_{s}.png' for s in (16, 48, 64, 96, 128)}
m['action']['default_icon'] = {str(s): f'icons/orba_{s}.png' for s in (16, 18, 19, 32, 36, 38, 64)}
m['action']['default_title'] = 'OrbaPass-Browser'
ecrire('manifest.json', json.dumps(m, ensure_ascii=False, indent=2))

remplacer('background/client.js', "'org.keepassxc.keepassxc_browser'", "'tech.orba.orbapass_browser'")
remplacer('common/global.js', 'KeePassXC-Browser', 'OrbaPass-Browser')
remplacer('common/global.js', 'icons/keepassxc_', 'icons/orba_')
remplacer('content/banner.js', "'KeePassXC-Browser Passwords'", "'OrbaPass-Browser'")
# aucune requête vers Internet : la recherche de mise à jour de KeePassXC est retirée
remplacer('background/keepass.js', 'keepass.checkForNewKeePassXCVersion = async function() {',
          'keepass.checkForNewKeePassXCVersion = async function() {\n    return; // OrbaPass : aucune requête réseau')
# passkeys : pas de requête « related origins » vers le site (OrbaPass ne les accepte pas)
remplacer('background/keepass.js', 'keepass.getPasskeysRelatedOrigins = async function(rpId) {',
          'keepass.getPasskeysRelatedOrigins = async function(rpId) {\n    return []; // OrbaPass : aucune requête réseau')

def nom(t):
    return t.replace('KeePassXC-Browser', 'OrbaPass-Browser').replace('KeePassXC', 'OrbaPass')
for f in out.glob('_locales/*/messages.json'):
    d = json.loads(f.read_text(encoding='utf-8'))
    for v in d.values():
        if 'message' in v: v['message'] = nom(v['message'])
    f.write_text(json.dumps(d, ensure_ascii=False, indent=2), encoding='utf-8', newline='\n')

# --- icônes et images ---
for f in (ici / 'icones').glob('orba_*.png'): shutil.copy(f, out / 'icons' / f.name)
for f in (ici / 'icones').glob('icon_*.png'):
    for style in ('colored', 'dark', 'light'):
        d = out / 'icons' / 'toolbar' / style
        etat = f.stem[5:]
        for cible in (f'icon_{etat}', f'icon_new_{etat}'):
            if (d / f'{cible}.png').exists(): shutil.copy(f, d / f'{cible}.png')
for f in list(out.glob('icons/keepassxc*.png')): f.unlink()
anneau = base64.b64encode((ici / 'icones' / 'orba_64.png').read_bytes()).decode()
svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><image width="64" height="64" href="data:image/png;base64,{anneau}"/></svg>\n'
ecrire('icons/keepassxc.svg', svg)
for f in out.glob('options/*.html'):
    ecrire(f.relative_to(out), lire(f.relative_to(out)).replace('KeePassXC-Browser', 'OrbaPass-Browser').replace('icons/keepassxc_', 'icons/orba_'))
remplacer('options/options.html', '<h1 class="text-uppercase text-white d-none d-md-flex px-3 pb-4 mt-4 mb-1">OrbaPass-Browser</h1>',
          '<h1 class="orba-marque d-none d-md-flex px-3 pb-4 mt-4 mb-1"><img src="../icons/orba_48.png" alt="">Orba<span>Pass</span></h1>')
s = lire('options/options.html')
s, n = re.subn(r'© 2017-2026 - \w+ Team', 'D’après KeePassXC-Browser © KeePassXC Team · GPL-3.0', s)
if n != 1: raise SystemExit('pied de page introuvable')
ecrire('options/options.html', s)
remplacer('popups/popup.html', '<div class="container">', '<div class="container">\n      <h1 class="orba-marque"><img src="../icons/orba_48.png" alt="">Orba<span>Pass</span></h1>')

# --- thème Orba ---
(out / 'orba').mkdir()
for f in ('montserrat-500.ttf', 'montserrat-600.ttf', 'LICENCE-Montserrat-OFL.txt', 'orba_bg.jpg'): shutil.copy(assets / f, out / 'orba' / f)

def halo(portee=10, anneaux=20):
    return ','.join(f'0 0 0 {i * portee / anneaux:g}px rgba(0,229,255,{0.085 * (1 - (i - 1) / anneaux) ** 2:.3f})' for i in range(1, anneaux + 1))

pages = (ici / 'orba-pages.css').read_text(encoding='utf-8').replace('HALO', halo())
ecrire('orba/orba.css', pages)
for f in out.glob('*/*.html'):
    s = f.read_text(encoding='utf-8')
    if '</head>' in s:
        f.write_text(s.replace('</head>', '  <link rel="stylesheet" href="../orba/orba.css">\n  </head>'), encoding='utf-8', newline='\n')
# fenêtres insérées dans les pages web (propositions, bannière)
contenu = (ici / 'orba-contenu.css').read_text(encoding='utf-8').replace('HALO', halo())
ecrire('css/colors.css', lire('css/colors.css') + contenu.split('/* BOUTONS */')[0])
ecrire('css/button.css', lire('css/button.css') + contenu.split('/* BOUTONS */')[1])

ecrire('css/autocomplete.css', lire('css/autocomplete.css') + (ici / 'orba-menu.css').read_text(encoding='utf-8').replace('HALO', halo()))
# police des éléments insérés dans les sites : données embarquées, ajoutées seulement quand un élément est créé
# (aucun fichier visible par les sites, aucune requête que leur CSP pourrait bloquer)
faces = ''.join(f"        ['{p}', '{base64.b64encode((assets / f'montserrat-{f}.ttf').read_bytes()).decode()}'],\n"
                for p, f in (('400 500', 500), ('600 800', 600)))
ecrire('content/orba-police.js', """'use strict';
// Montserrat (licence OFL, voir orba/LICENCE-Montserrat-OFL.txt)
let orbaPoliceAjoutee = false;
const orbaPolice = function() {
    if (orbaPoliceAjoutee) {
        return;
    }
    orbaPoliceAjoutee = true;
    for (const [weight, data] of [
""" + faces + """    ]) {
        const bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0));
        document.fonts.add(new FontFace('OrbaPass Montserrat', bytes, { weight }));
    }
};
""")
scripts = m['content_scripts'][0]['js']
scripts.insert(scripts.index('content/ui.js'), 'content/orba-police.js')
ecrire('manifest.json', json.dumps(m, ensure_ascii=False, indent=2))
remplacer('content/ui.js', 'const createStylesheet = function(file) {', 'const createStylesheet = function(file) {\n    orbaPolice();')
for f in ('autocomplete', 'banner', 'button', 'notification'):
    css, n = re.subn(r'font-family:[^;}]*?(\s*!important)?;', lambda x: "font-family: 'OrbaPass Montserrat', 'Segoe UI', sans-serif" + (x[1] or '') + ';', lire(f'css/{f}.css'))
    if not n: raise SystemExit(f'css/{f}.css : aucune police à remplacer')
    ecrire(f'css/{f}.css', css)

# icône noire illisible sur le fond sombre : dessinée en lavande
ecrire('icons/custom_login_fields.svg', lire('icons/custom_login_fields.svg').replace('<svg ', '<svg fill="#cba0ff" ', 1).replace('#000000', '#cba0ff').replace('#000', '#cba0ff'))
# icônes vertes de KeePassXC posées dans les champs des pages : au bleu Orba
for f in ('otp.svg', 'key.svg', 'locked.svg', 'disconnected.svg'):
    ecrire('icons/' + f, lire('icons/' + f).replace('#6cac4d', '#0078ff').replace('#6CAC4D', '#0078ff'))
shutil.copy(ici / 'LICENSE-GPL-3.0.txt', out / 'LICENSE')
ecrire('MODIFICATIONS.txt', 'OrbaPass-Browser est une version modifiée de KeePassXC-Browser 1.10.5.1 (© KeePassXC Team, GPL-3.0),\n'
       'https://github.com/keepassxreboot/keepassxc-browser. Modifications par Orba Tech, 2027-01-01 : nom, icônes, thème,\n'
       'hôte natif OrbaPass, retrait de la recherche de mise à jour. Détail : orbapass-browser/construire.py\n'
       'dans https://github.com/btalal/OrbaScape.\n'
       'Ce projet n’est pas affilié à KeePassXC.\n')
print('OrbaPass-Browser', VERSION, 'construit')

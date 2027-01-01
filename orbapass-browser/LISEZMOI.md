# OrbaPass-Browser : reconstruction

Extension dérivée de [KeePassXC-Browser](https://github.com/keepassxreboot/keepassxc-browser) 1.10.5.1
(© KeePassXC Team, GPL-3.0). Toutes les modifications sont dans `construire.py`.

1. Récupérer les sources de KeePassXC-Browser 1.10.5.1 (dossier `keepassxc-browser` du dépôt officiel,
   celui qui contient `manifest.json`) et les placer dans `vendor/keepassxc-browser-1.10.5.1/`.
2. Lancer `python construire.py` : l'extension est écrite dans `../orbascape/orbapass/`.
3. Facultatif : `icones.ps1` refait les icônes à partir de `assets/logo.png`.

Montserrat est sous licence OFL (`assets/LICENCE-Montserrat-OFL.txt`).

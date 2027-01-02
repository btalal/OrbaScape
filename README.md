<p align="center"><img src="docs/orbascape-banniere.png" alt="OrbaScape" width="100%"></p>
<p align="center"><img src="orbascape/branding/icones/orbascape-128.png" alt="Logo OrbaScape" width="96"></p>
<p align="center"><img src="https://img.shields.io/badge/Windows_x64-00E5FF?style=flat-square&amp;labelColor=0A1433" alt="Windows x64"> <img src="https://img.shields.io/badge/Base_Helium-0078FF?style=flat-square&amp;labelColor=0A1433" alt="Base Helium"> <img src="https://img.shields.io/badge/GPL--3.0-4B3DFF?style=flat-square&amp;labelColor=0A1433" alt="GPL-3.0"> <img src="https://img.shields.io/badge/En_pr%C3%A9paration-A64DFF?style=flat-square&amp;labelColor=0A1433" alt="En préparation"></p>

# OrbaScape

**Navigateur académique et de recherche**, pensé pour un lycée professionnel, construit sur [Helium](https://github.com/imputnet/helium) (GPL-3.0, moteur Chromium). OrbaScape n'est affilié ni aux auteurs de Helium, ni à ceux de KeePassXC, ni à Pix.

**Français** · [English](README.en.md) · [Wiki](https://github.com/btalal/OrbaScape/wiki)

<p align="center"><img src="docs/captures/accueil.png" alt="Page d'accueil d'OrbaScape" width="85%"></p>

## Points forts

- **OrbaCorrecteur** : français, anglais, espagnol et italien par défaut (grammaire en français et en anglais), intégré, **local** et **activé par défaut** (aucune version publiée pour l'instant).
- **OrbaProf** : un cours au format PDF, projeté et annoté au stylet, directement dans le navigateur.
- **OrbaPass-Browser** : remplissage des identifiants depuis un coffre local, sans compte ni serveur.
- **Pix Companion** présente par défaut, pour la certification Pix.
- **Startpage** sur la page d'accueil : des recherches sans profil ni historique côté moteur.
- **uBlock Origin** fourni (hérité de Helium) : publicités et pisteurs bloqués.
- **Réglages d'établissement** prêts à importer : vie privée, postes partagés, postes des élèves.
- **Identité Orba** : thème, menus arrondis, halo visible au clavier, page d'accueil.

## Recherche : Startpage

Le champ de la **page d'accueil** cherche avec [Startpage](https://www.startpage.com). D'après sa [politique de confidentialité](https://www.startpage.com/en/privacy-policy/) :

- ni vos recherches ni votre adresse IP ne sont enregistrées (exception : les robots abusifs) ;
- aucun cookie de suivi, des annonces non personnalisées ;
- éditeur aux Pays-Bas, soumis au RGPD, serveurs dans l'Union européenne pour les visiteurs européens ;
- **Anonymous View** permet d'ouvrir un résultat sans se présenter au site visité.

Ces garanties sont celles déclarées par Startpage, non vérifiées par nous. La **barre d'adresse** utilise aussi Startpage par défaut sur un profil neuf ; le moteur reste modifiable dans les paramètres.

## OrbaProf, le mode cours

| Besoin | Outils |
|---|---|
| Écrire | stylet (avec gomme), stylo, surligneur, couleurs et épaisseur, formes (droite, flèche, rectangle, ellipse), « le doigt écrit » |
| Géométrie | règle, équerre, rapporteur, compas |
| Supports | page unie, Seyès, petits carreaux, millimétré, repère ; images collées |
| Vidéoprojecteur | pointeur laser, rideau, projecteur, agrandir une zone, minuteur, vue élèves sur le second écran |
| Garder | annuler / rétablir, masquer les annotations, export du PDF annoté |

Interface en français, anglais, espagnol, italien et arabe. Les fichiers restent sur le poste. Bibliothèques : PDF.js (Apache 2.0), pdf-lib (MIT).

<p align="center"><img src="docs/captures/orbaprof.png" alt="OrbaProf : un cours PDF annoté" width="85%"></p>

## OrbaCorrecteur : orthographe et grammaire

OrbaScape a son extension **OrbaCorrecteur**, **intégrée et activée par défaut** : elle corrige les textes saisis sur les sites (messagerie, ENT, formulaires) **sans qu'aucun texte quitte le poste**.

Quatre langues par défaut : **français, anglais, espagnol et italien**.

| Langue | Correction |
|---|---|
| Français | orthographe, grammaire et typographie, avec [Grammalecte](https://grammalecte.net) (GPL-3.0) |
| Anglais | grammaire avec [Harper](https://writewithharper.com) (Apache 2.0), orthographe |
| Espagnol, italien | orthographe seulement, par le correcteur de Chromium (aucun moteur de grammaire local trouvé) |
| Arabe | aucune correction : Chromium n'a pas de dictionnaire arabe |

- Fautes soulignées ; un clic propose les corrections, « Ignorer » ou « Ajouter au dictionnaire ».
- Interrupteur général et « Sur ce site » dans la barre d'outils ; menu au thème Orba en 5 langues.
- Les champs de mot de passe ne sont jamais lus.
- Pas encore : Google Docs et éditeurs dessinés, PDF, reformulation.

**État au 1er janvier 2027 :** intégré au navigateur compilé, où il démarre (essai automatique sans écran) ; **corrections pas encore vérifiées à l'écran dans cette version, et aucune version publiée**. Les dictionnaires d'orthographe (français, anglais, espagnol, italien) se téléchargent par les services Helium, que l'utilisateur doit activer (à vérifier après compilation). La règle permettant à l'établissement de l'interdire reste à essayer.

<p align="center"><img src="docs/captures/correcteur.png" alt="Correction d'une faute en français" width="85%"></p>

## Mots de passe

OrbaPass-Browser (dérivée de KeePassXC-Browser, GPL-3.0, Manifest V3) reste inactive tant que l'application **OrbaPass**, distincte et **pas encore diffusée**, n'est pas sur le poste.

- Coffre **KDBX 4.1**, lisible par KeePassXC ; dérivation **Argon2id** ; intégrité **HMAC-SHA-256**.
- Échanges chiffrés entre extension et application (libsodium), association approuvée par l'utilisateur.
- Remplissage après un geste seulement, sur le bon domaine, en HTTPS (sauf adresse locale ou enregistrée en http).
- **Passkeys** (WebAuthn) et codes à usage unique **TOTP** (RFC 6238).
- Dans l'application : verrouillage automatique, presse-papiers effacé, fenêtre exclue des captures d'écran.

<p align="center"><img src="docs/captures/orbapass-extension.png" alt="Réglages de l'extension OrbaPass-Browser" width="85%"></p>

<p align="center"><img src="docs/captures/orbapass-coffre.png" alt="Application OrbaPass, coffre fictif" width="85%"></p>

<p align="center"><img src="docs/captures/extensions.png" alt="uBlock Origin fourni" width="85%"></p>

## Sécurité et protocoles

**Hérités du moteur Chromium** (non testés par nous) : bac à sable et isolation des sites, TLS 1.3 avec échange de clés post-quantique, HTTP/3 (QUIC), WebAuthn, WebRTC, WebAssembly, WebGPU.

**Réglages d'établissement** (fichiers [`reglages/`](reglages/), **proposés, pas essayés, non appliqués par défaut**) :

| Domaine | Réglage |
|---|---|
| Transport | HTTPS d'abord, TLS 1.2 minimum |
| Réseau | DNS chiffré coupé : le DNS et le filtrage du lycée restent appliqués |
| Collecte | statistiques, suggestions, correcteur en ligne, préchargement, synchronisation et connexion au navigateur coupés |
| Données personnelles | mots de passe et formulaires non enregistrés dans le navigateur, cookies tiers bloqués sauf sites scolaires |
| Permissions | position et notifications refusées, fenêtres surgissantes bloquées sauf sites scolaires |
| Extensions | installation interdite, sauf Pix Companion |
| Postes partagés | tout est effacé à la fermeture |
| Postes des élèves | IA génératives, réseaux sociaux, jeux, streaming, paris en ligne et contournements bloqués ; YouTube en mode restreint |

La liste de blocage est indicative et incomplète : elle ne remplace pas le filtrage du réseau et ne vaut pas pour les autres navigateurs du poste.

## RGPD

- OrbaScape n'ajoute aucune télémétrie, aucun compte et aucun serveur Orba.
- **Des connexions sortantes subsistent** : Helium interroge Google pour la mise à jour d'extensions et adtidy.org pour les filtres ; Pix Companion vient du Chrome Web Store.
- Un navigateur seul ne rend pas un établissement conforme : il **facilite la conformité**. La notice de confidentialité reste à rédiger.

## Limites connues

- La protection de Google contre les sites dangereux (Safe Browsing) est absente : le filtrage du réseau reste nécessaire.
- Pas de Widevine : les vidéos protégées ne sont pas lues.
- Pix annonce Chrome, Edge et Firefox, pas OrbaScape : à vérifier avant une certification.
- Paquets non signés ; pas de mise à jour automatique du navigateur.

## État et suite

- Windows x64, compilé sur GitHub Actions. **Aucune version n'est publiée.**
- Essayé par l'auteur : nom, logo, thème, page d'accueil et OrbaProf. OrbaPass-Browser 0.4.1 est dans les sources ; le navigateur reste à recompiler avec elle et à essayer.
- Prévu, pas encore fait : installateurs pour tous les comptes, Linux, Android.

## Référentiels et sources consultés

> **OrbaScape n'est ni certifié, ni homologué, ni audité par un organisme indépendant.** Les textes ci-dessous ont guidé les choix ; aucun ne « valide » l'application.

| Source | Ce qui en a été retenu | Limite |
|---|---|---|
| [Doctrine technique du numérique pour l'éducation](https://doctrine-technique-numerique.forge.apps.education.fr/) (septembre 2026) | cadre visé : RGPD, RGS, référentiels ANSSI et CNIL, HTTPS, ÉduConnect | elle ne fixe pas de réglages de navigateur ; les textes ANSSI et CNIL qu'elle cite n'ont pas été relus un par un |
| RGPD | ne rien collecter | « facilite la conformité » seulement ; notice de confidentialité à rédiger |
| [Certification CSPN ANSSI de KeePassXC 2.7.9](https://messervices.cyber.gouv.fr/visas/ANSSI-CSPN-2025-16-rapport.pdf) (ANSSI-CSPN-2025/16) | repère : niveau de sécurité d'un coffre KDBX de référence | **ne couvre pas OrbaPass** |
| [Scarlata, Torrisi, Backendal, Paterson, USENIX Security 2026](https://www.usenix.org/conference/usenixsecurity26/presentation/scarlata) (ETH Zurich, USI) | pas de serveur, pas de récupération de mot de passe, pas de repli vers un chiffrement plus faible | l'étude porte sur des gestionnaires en ligne |
| Travaux de 2025 sur le détournement de clic des extensions | remplissage seulement après un geste | référence générale |
| [RFC 6238](https://www.rfc-editor.org/rfc/rfc6238) | codes à usage unique (TOTP), essayés avec les valeurs de la norme | |
| [Public Suffix List](https://publicsuffix.org/) (MPL 2.0) | vérification du domaine pour les passkeys | copie figée à la compilation |
| Règlement européen sur la cyber-résilience (CRA) | navigateurs et gestionnaires de mots de passe : produits « importants » de classe I | application à ce projet non vérifiée |

**OrbaPass** (application locale de mots de passe, distincte de ce dépôt) a fait l'objet d'essais automatisés et d'une relecture par son propre développeur assisté par une IA : ce n'est pas un audit indépendant. Limite connue : les mots de passe restent en mémoire tant que le coffre est ouvert.

<details>
<summary><b>Compilation (documentation de helium-windows, en anglais)</b></summary>

Windows packaging for [Helium](https://github.com/imputnet/helium).

## Credits

This repo is based on
[ungoogled-chromium-windows](https://github.com/ungoogled-software/ungoogled-chromium-windows),
but is pretty heavily modified for Helium. Huge shout-out to everyone behind ungoogled-chromium,
they made working with Chromium infinitely easier.

A huge thank you to [Depot](https://depot.dev/) for sponsoring our runners, which handle the Windows
builds of Helium. Their high-performance infrastructure lets us compile and package Helium at least
8 times faster than with GitHub-hosted runners, allowing us to release new builds within hours, not days.

## License
All code, patches, modified portions of imported code or patches, and
any other content that is unique to Helium and not imported from other
repositories is licensed under GPL-3.0. See [LICENSE](LICENSE).

Any content imported from other projects retains its original license (for
example, any original unmodified code imported from ungoogled-chromium remains
licensed under their [BSD 3-Clause license](LICENSE.ungoogled_chromium)).

## Building

### Setting up

On Windows 11, run this in an elevated PowerShell:

```powershell
irm https://raw.githubusercontent.com/imputnet/helium-windows/main/devutils/setup.ps1 | iex
```

It installs Git, clones helium-windows onto a [Dev Drive](https://learn.microsoft.com/en-us/windows/dev-drive/),
creating one if there isn't one yet, and installs Visual Studio, Python, 7-Zip, q and the other
requirements from [`.config\configuration.winget`](.config/configuration.winget). It skips what
is already done, so it is safe to run again, including from a checkout with
`powershell -ExecutionPolicy Bypass -File devutils\setup.ps1`. A checkout that isn't on a Dev
Drive gets a new clone on one, since builds are much faster there. See `Get-Help devutils\setup.ps1`
for options such as `-SkipDevDrive`, which you can pass like this:

```powershell
iex "& {$(irm https://raw.githubusercontent.com/imputnet/helium-windows/main/devutils/setup.ps1)} -SkipDevDrive"
```

### Building a release

In PowerShell, from the checkout:

```powershell
# Replace TAG_OR_BRANCH_HERE with a tag or branch name
git checkout --recurse-submodules TAG_OR_BRANCH_HERE
python build.py
python package.py
```

A zip archive and installers will be created under `build`.

If `build.py` fails while downloading, remove `build\download_cache` and run it again. If it
fails later, remove everything in `build` except `download_cache` before running it again.

## Developer info

Load the development tools into PowerShell from the checkout, then set up the source tree:

```powershell
. .\dev.ps1
he setup    # or `he setup -c` to clone Chromium instead of downloading it
he build
he run
```

Run `he` to list the other commands, such as `he sub`/`he unsub` for domain and name
substitution, `he pull` to update both repositories, and `he wt` for worktrees.

### Updating patches

`he setup` merges the helium-chromium patches into `patches` and applies them all with q.
Use `q` (or `quilt`, an alias for it) in `build\src` to edit and refresh patches. See
ungoogled-chromium's [docs/developing.md](https://github.com/ungoogled-software/ungoogled-chromium/blob/master/docs/developing.md#updating-patches)
section "Updating patches" for the workflow. Before committing, run `he unmerge` to move the
shared patches back, then `.\devutils\check_patch_files.sh` from Git Bash to check the series.
Run `he merge` to continue working afterwards.

### Updating the pruning list

```powershell
python helium-chromium\devutils\update_lists.py -t build\src --domain-regex helium-chromium\domain_regex.list
```

</details>

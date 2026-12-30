# OrbaProf (0.1.0, essai)

Le mode cours d’OrbaScape.

Projeter un PDF et écrire dessus au stylet. Extension pour Helium, Edge et Chromium, licence GPL-3.0. Aucune donnée envoyée.

## Installer pour essayer

1. Ouvrir `helium://extensions`, activer le **mode développeur**.
2. **Charger l'extension non empaquetée** et choisir ce dossier.
3. Sur un PDF ouvert, cliquer sur l'icône OrbaProf (ou ouvrir le fichier dans le mode cours).
   Pour les fichiers du disque : activer « Autoriser l'accès aux URL de fichier » dans la fiche de l'extension.

## Dans Microsoft Edge

Même dossier, sans changement : `edge://extensions`, activer le **mode développeur**, puis **Charger l’élément décompressé**. L’archive `dist/orbaprof-0.1.0.zip` sert à la copier sur un autre poste (la décompresser d’abord).

## Gestes

| Geste | Effet |
|---|---|
| Stylet | écrit (gomme du stylet ou bouton latéral : efface) |
| Un doigt / deux doigts | déplacer, balayer pour changer de page / zoomer |
| « Le doigt écrit » | pour les tableaux tactiles sans stylet |
| Instrument | glisser pour déplacer, pastille ↻ pour tourner, tracer le long du bord avec le stylo |
| Compas | premier geste : centre et rayon ; ensuite tracer près du cercle pointillé |
| Flèches, Page préc./suiv. | changer de page (télécommandes de présentation) |
| P, H, E, Ctrl+Z, Ctrl+Y | stylo, surligneur, gomme, annuler, rétablir |

**Vue élèves :** le bouton écran ouvre une seconde fenêtre à glisser sur le vidéoprojecteur (affichage Windows en « Étendre »), puis F11. Le rideau et le projecteur y sont opaques.

Bibliothèques : PDF.js 6.5.438 (Apache 2.0), pdf-lib 1.17.1 (MIT).

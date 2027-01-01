# Reconstruire OrbaCorrecteur

1. Placer Grammalecte 2.3.0 (extension officielle, décompressée) dans `vendor/grammalecte-2.3.0/`.
2. Placer le paquet npm `harper.js` 3.2.0 décompressé dans `vendor/harper-3.2.0/package/`.
3. `python construire.py` : la sortie est `orbascape/orbacorrecteur/`, intégrée à OrbaScape par `orbascape/overlay.py`.

Règle d'établissement pour interdire le correcteur : [gpo/](gpo/LISEZMOI.md).

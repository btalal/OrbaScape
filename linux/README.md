# OrbaScape pour Linux (x86_64)

Recette : [`imputnet/helium-linux`](https://github.com/imputnet/helium-linux) figée à la version 0.23.4.1 (GPL-3.0),
plus la même couche `orbascape/` que la version Windows. Rien de la recette n'est recopié ici : les workflows la
récupèrent, puis `appliquer.py` y branche la couche.

- `Check OrbaScape Linux layer` : prépare les sources et ne compile que ce qu'OrbaScape modifie.
- `Build OrbaScape for Linux` : compilation complète, puis `orbascape-<version>-linux-x86_64.tar.xz`
  (à décompresser à la racine : `tar -xJf … -C /`).

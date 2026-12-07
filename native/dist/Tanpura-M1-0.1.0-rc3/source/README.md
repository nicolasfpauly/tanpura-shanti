# Tanpura — M1 — 0.1.0-rc3

OP-1 original / Hundekraft 3.3.2. Un seul moteur : `tanpura.knl`.

## Ce qui change

- Le potard rouge choisit Gouttes, Rotation ou Ornements. Plus de Shift + bleu.
- Les évitements sont verrouillés à −100 : aucun miroir d’évitement interne n’est ajouté. Les croisements restent indépendants dans le tracé ; ce ne sont pas des soudures. Le détachement peut toujours créer plusieurs ornements séparés.
- Matrices progressives, limitées à 10 lignes et 20 colonnes : 3×3, 4×4, 5×5, 6×6, 7×7, 8×7, 8×8, 10×7, 10×8, 12×7, 12×8, 10×10, 12×10, 14×10, 16×10, 18×10, 20×10.
- Cadrage sur les points réellement présents et sur la hauteur visible de chaque dalle (156, 188 ou 198 pixels). Le motif est centré, avec des marges ; les grandes grilles utilisent la largeur. Les petites grilles peuvent devenir légèrement rectangulaires, avec une déformation limitée à 1,35×.
- Trois tronçons ondulent doucement au repos. Chaque note excite quatre tronçons, avec de petits retards ; les points restent fixes et le kolam reste entièrement dessiné. Aucun déplacement global de l’image.
- Bleu, vert et blanc ont 33 crans, lissés côté audio ; le rouge a trois positions.

## Commandes

| Potard | Son | Visuel |
|---|---|---|
| Bleu | Pincement et attaque de la corde | Matrice |
| Vert | Jawari / contact au chevalet | Détachement inversé : à gauche, plus d’espaces ; à droite, plus de liaisons |
| Blanc | Corps et dispersion | Évidement inversé : à gauche, moins de points ; à droite, plus de points |
| Rouge | Aucun changement sonore | Gouttes → Rotation → Ornements |

Le kolam Ornements conserve davantage d’espaces dans toute la course du vert ; le vert n’a donc pas exactement la même plage de détachement dans les trois familles. Les variations de masque restent symétriques, et les anneaux isolés sont supprimés.

La résonance sonore est désormais fixée au centre de son ancienne course : le rouge ne module plus le DSP. Les notes se jouent au clavier ou au séquenceur de l’OP-1. Le moteur garde l’ADSR natif de T2 ; sa réverbération interne est située après l’enveloppe et peut prolonger la queue. Pour comparer le timbre, commencer avec le preset Naturel, attaque T2 courte, sustain haut, LFO et effet T3 éteints.

Le moteur de voix de rc1 a été repris, sans sa libération privée à la remontée de touche ni son arrêt anticipé : T2 conserve cette responsabilité. À résonance centrale, trois comparaisons de notes tenues donnent un signal de voix avant ADSR identique à rc1. Cette comparaison ne reproduit pas la sortie complète du firmware sur l’OP-1, et ne démontre pas à elle seule que la différence sonore entendue est résolue sur matériel.

## Installation

Ajouter `tanpura.knl` dans **Your plugins** du [Workshop Hundekraft](https://hundekraft.github.io/op1-workshop/), puis utiliser Review changes → Send to OP-1 et le redémarrage demandé. Il remplace le même moteur `tanpura`. Aucun firmware n’est fourni ici.

Les presets rc2 utilisent encore le rouge comme résonance et Shift + bleu comme type de kolam. Préférer les presets rc3 fournis dans le paquet : copier leur dossier `tanpura` dans `synth/` sur le disque USB de l’OP-1, puis éjecter proprement et laisser synchroniser.

## Validation et limites

Compilation BF524 / GCC Blackfin 13.3.0, chargeurs KNL C et Python, tests mémoire / DSP sur ordinateur et contrôles de géométrie effectués. Voir `VALIDATION.md`. La fluidité graphique, la charge DSP et le retour du timbre sur matériel attendent ton essai. Les images, animations et WAV du paquet viennent du banc C hôte, pas d’un émulateur complet.

## Recompiler

Télécharger le [SDK 3.3.2](https://hundekraft.github.io/op1-workshop/source/hundekraft-3.3.2-source.tar.gz) et vérifier le [SHA-256](https://hundekraft.github.io/op1-workshop/source/hundekraft-3.3.2-source.tar.gz.sha256) :
`eabeb668bc577e10633400ada35ff5ac8be6ef1318796c0318f03a878990a97f`.

Depuis le dossier `source/` :

```sh
python3 tools/build.py --sdk /chemin/hundekraft-3.3.2-source --toolchain-bin /chemin/bin
python3 tools/check.py
python3 tools/check-loader.py --sdk /chemin/hundekraft-3.3.2-source
```

Le fichier compilé est `build/tanpura.knl`. Régénérer les masques : `node tools/generate-atlas.cjs`. Aucun firmware, NAND ou OTP n’est nécessaire pour compiler.

Licence GPL-3.0-or-later avec permission OP-1 ; Kolam Maker par Olivier Giulieri, MIT. Voir `LICENSE`, `NOTICE`, `LICENSE-KOLAM-MAKER`.

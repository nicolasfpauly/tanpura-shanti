# Tanpura M5 — 0.1.0-rc2

Synthé natif pour OP-1 original / Hundekraft **3.3.2**. Un seul fichier : `tanpura.knl`.
Première version à essayer sur l’instrument ; aucun OP-1 physique n’a été utilisé pour la validation.

## Installation

Dans [OP-1 Workshop](https://hundekraft.github.io/op1-workshop/), ajoute `tanpura.knl` à **Your plugins**, puis utilise le parcours **Review changes → Send to OP-1** et le redémarrage demandé par le Workshop. Choisis ensuite `tanpura` dans la liste des moteurs de synthèse. Le fichier ne se copie pas dans un dossier du disque USB ordinaire de l’OP-1.

Le plugin est compilé avec le SDK 3.3.2. La compatibilité de chargement avec 3.4 beta reste à confirmer sur ton appareil ; ce paquet ne contient et n’installe aucun firmware.

## Commandes

| Potard | Son | Visuel M5 |
|---|---|---|
| Bleu | Pincement, attaque ; extrêmes vers des textures de drone | Complexité des entrelacs et évitements structurés |
| Vert | Jawari, contact et couleur du chevalet | Matrice, de 3 à 12 colonnes ; format rectangulaire automatique aux grandes tailles |
| Blanc | Corps, dispersion ; graves sombres à gauche, partiels inhabituels à droite | Évidement inversé : vers la gauche on crée des espaces ; vers la droite on densifie |
| Orange | Résonance et réverbération ; extrêmes plus longs et étranges | Durée et amplitude des vibrations locales |
| Shift + bleu | Choix enregistré avec le son | Gouttes → Rotation → Ornements |

Au centre des potards : tanpura naturel et famille Gouttes. Les notes viennent du clavier ou du séquenceur de l’OP-1. Six voix sont prévues, avec le volume et la vélocité traités par l’enveloppe native. Pas de générateur de pincements ni de séquenceur autonome dans le plugin.

Le kolam reste intégralement dessiné. Les points sont visibles et immobiles. Un pincement excite un court morceau de ligne, épinglé à ses extrémités et au croisement central. Le tracé ne se dévoile jamais progressivement. Pas de contrôle Tension ni de page de mapping : M5 est fixe. L’ADSR natif de T2 agit sur les voix : Attack, Decay, Sustain et Release sont traités par le firmware. La libération privée de la première build a été retirée. La réverbération interne est après l’ADSR et peut donc continuer à résonner après la fin des voix, comme un effet en T3.

## Différences avec le navigateur

Le son a été porté en calcul entier : guide d’onde, jawari asymétrique, couche d’oscillateurs graves et inharmoniques aux extrêmes, deux réservoirs de réverbération. Le bus synthé de l’OP-1 est mono : la réverbération stéréo du navigateur est repliée en mono. Ce n’est pas une restitution bit à bit du moteur flottant du navigateur ; l’écoute sur l’instrument doit confirmer l’équilibre.

La topologie est préparée à l’avance : 33 positions visuelles pour le bleu, 17 pour le blanc et 10 tailles de matrice, dans chaque famille. Les paramètres sonores restent continus et lissés. Les points de base, les masques et les principes du M5 v17 sont conservés. Le rendu conserve l’échelle des cellules et s’adapte aux dalles natives 320, 376 et 400 pixels, dans l’espace logique 320 × 160.

## Validation

- Compilation Blackfin BF524 avec le packer officiel et le SDK Hundekraft 3.3.2.
- 16 830 réglages dans l’atlas ; 3 750 topologies uniques, toutes retracées par le C natif avec couverture de quatre segments par point actif.
- Contrôle géométrique de 102 rendus : circuits fermés, enroulement autour des points et distance au trait ; suppression des vagues et des petits anneaux isolés dans le générateur.
- Tests C sous AddressSanitizer et UndefinedBehaviorSanitizer : rendu, limites mémoire, trois dalles, six voix, réglages extrêmes, objets de voix et vtables préservés, vibrations locales et points fixes.
- Les pics du banc logiciel à six voix restent sous 7 300/32 767 après le bus ; le banc audio hôte utilise des voix à plein gain et ne reproduit pas la courbe ADSR du firmware.
- Ces tests sur ordinateur ne mesurent pas les délais DSP du vrai Blackfin. La charge et l’écoute sur matériel restent à vérifier.

Depuis la 0.1.0-rc2, le flag `own_envelope` est désactivé, le callback `finished` est nul et aucune enveloppe privée de relâchement ne concurrence T2. M5 et Shift + bleu restent identiques à la première build. Le M1 aux courses inversées reste, pour comparaison, dans une preview séparée.

Voir `VALIDATION.md` pour le résultat du contrôle en émulation et `validation/` pour les rapports et images.

## Recompiler

Télécharger le [SDK 3.3.2](https://hundekraft.github.io/op1-workshop/source/hundekraft-3.3.2-source.tar.gz) et vérifier son [SHA-256](https://hundekraft.github.io/op1-workshop/source/hundekraft-3.3.2-source.tar.gz.sha256) :
`eabeb668bc577e10633400ada35ff5ac8be6ef1318796c0318f03a878990a97f`.

Avec Python 3 et `bfin-elf-gcc`, `bfin-elf-ld`, libgcc (GCC 13.3.0) :

```sh
python3 tools/build.py --sdk /chemin/hundekraft-3.3.2-source --toolchain-bin /chemin/bin
```

Le résultat est `build/tanpura.knl`. Le SDK suffit : aucun fichier de firmware, NAND ou OTP n’est nécessaire pour compiler ce plugin.

Pour les tests sur Mac : `python3 tools/check.py` (clang). Pour régénérer l’atlas : `node tools/generate-atlas.cjs` (quelques secondes). `tools/prepare-dsp.py` prépare le guide d’onde natif à partir de `reference_audio/`. Le répertoire `visual_sources/` contient les sources exactes de la géométrie validée, avec attribution MIT à Kolam Maker.

Licence GPL-3.0-or-later avec permission de combinaison OP-1 ; voir `LICENSE`, `NOTICE`, `LICENSE-KOLAM-MAKER`.

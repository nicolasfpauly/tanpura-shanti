# Tanpura / Psyché — 0.3.0-rc1

OP-1 original, SDK Hundekraft 3.3.2. Identité de moteur `tanpura` conservée.

| Potard | Son | Visuel |
|---|---|---|
| Bleu | Diffusion mono du timbre | Taille de matrice, puis deux satellites |
| Vert | Désaccord des partiels | Algorithmes intérieurs et variations fines |
| Blanc | Retrait/renforcement des harmoniques | Cadre progressif et espaces autour du centre |
| Rouge | Résonance | Intensité de base, rouge et vibration locale aux extrêmes |

La diffusion n’est pas une sortie stéréo : le moteur natif reste mono. Le modèle sonore correspond au C de la preview v35. T2 garde l’ADSR final ; rien ne contourne l’extinction de l’enveloppe. T3/LFO sont désactivés dans les presets livrés pour faciliter l’essai.

Le visuel retenu est **Moiré psyché**, avec remplacement **grain par grain** pendant environ 720 ms entre les motifs. Matrice carrée, pas fixe de 16, centre limité à 9×9. Le blanc conserve les points du cœur et compose un cadre ouvert, tressé ou relié. Le rouge augmente l’intensité du trait (12 % → 40 % → 100 %), puis le teinte de rouge dans les derniers 35 % de la course positive. Les points restent blancs et fixes.

Le port optique utilise une grille de 64×32 cellules, des tables de sinus et des phases entières précalculées aux changements de commandes. L’énergie des enveloppes de voix pilote la montée/retombée. Le champ arrière est limité à 384 grains. Les optimisations de raster sparse et le centrage corrigé de la RC3 sont conservés. Cette adaptation n’est pas un rendu pixel identique à la preview flottante ; sa fluidité réelle reste à apprécier sur le matériel.

## Presets

`net`, `tanpura`, `nuage` et `psyche`. Ce dernier reprend les commandes de la dernière preview : bleu +62, vert +12, blanc +69, rouge +86, avec une enveloppe de nappe. Utiliser `psyche` pour commencer, puis régler T2 selon la durée souhaitée.

## Installation

Le paquet contient `tanpura.knl` et `presets/tanpura/`. Le transfert SysEx local n’envoie que ces cinq fichiers, jamais de firmware. Le journal de transfert distingue réception CRC, confirmation T1 et vérification après redémarrage. Le même KNL peut être installé dans le Workshop officiel Hundekraft.

## Recompiler

Avec le SDK officiel 3.3.2 et la toolchain GCC Blackfin 13.3.0 :

```
node tools/generate-fine-atlas.cjs
python3 tools/build.py --sdk /chemin/SDK --toolchain-bin /chemin/bin
clang -std=c11 -O2 -g -fsanitize=address,undefined -Itests/include -Itanpura tests/psyche.c -lm -o build/psyche-check
./build/psyche-check
python3 tools/check-loader.py --sdk /chemin/SDK
python3 tools/make-presets.py
python3 tools/package.py
```

GPL-3.0-or-later avec permission OP-1 ; Kolam Maker par Olivier Giulieri sous MIT. SDK, firmware, NAND et OTP exclus du paquet.

# Tanpura / Nuage harmonique — 0.2.0-rc2

OP‑1 original, SDK Hundekraft 3.3.2. Mise à jour du même moteur `tanpura`.

Le son reprend la direction « Nuage harmonique » retenue dans la preview v31 : corde pincée, contact jawari, 28 partiels à battements lents et modulation de phase légère. Les trois commandes sonores à zéro donnent le tanpura de référence ; ensemble à −100 elles donnent une corde plus nette ; ensemble à +100 elles font apparaître le nuage entretenu.

| Potard | Son | Kolam |
|---|---|---|
| Bleu | Excitation de la corde | Matrice, puis satellites |
| Vert | Harmoniques / jawari | Tressage, Gouttes, Rubans, Nœuds, Rotation |
| Blanc | Résonance du modèle | Évidement inversé : à droite, tous les points |
| Rouge | Aucun changement sonore | Centre, Cadre, Ornements, Losange |

Grille fixe de 14 unités, cellules carrées. Centre/Cadre/Ornements : maximum 9 × 9 ; Losange : 7 × 7. Le bleu ajoute ensuite deux satellites de 3 × 3, puis de 5 × 5, à x=48 et x=272. Le vert utilise les décisions de tracé de la v31, avec symétries, gouttes et entrelacs, sans les anciennes chaînes de vagues.

Le trait granuleux est complet au repos, à 40 % d’intensité, avec des points fixes d’un pixel logique. Chaque voix déclenche une traînée avec montée progressive, puis extinction. Les changements de dessin se font par remplacement ordonné des grains pendant environ 720 ms. Aucun dessin progressif ni déplacement global.

## Fluidité — rc2

Le moteur sonore et les réglages sont ceux de rc1. Le rendu conserve les mêmes 519 motifs et le même grain de base, mais indexe les pixels par trajet et longueur. Les traînées utilisent de petites plages triées ; la projection écran et les niveaux de gris sont précalculés. Seuls les pixels d’encre sont écrits dans le raster que le firmware vient d’effacer. Les trames de contrôle non affichées n’exécutent plus le rendu de lumière.

Sur le banc C de ce Mac, le temps par trame est réduit d’un facteur de 3,8 à 4,75 selon la dalle et le nombre de notes. Ces chiffres ne sont pas des FPS mesurés sur l’OP‑1. Sur la dalle 400, le cas dense écrit environ 11 800 pixels au lieu de 79 200 ; six traînées parcourent environ 600 grains locaux. La cadence visuelle demandée est de 30 mises à jour/s, sous réserve du budget réel du firmware.

## Installation et essai

Ajouter `tanpura.knl` dans **Your plugins** du Workshop Hundekraft, puis utiliser **Review changes → Send to OP‑1** et suivre la demande de redémarrage. Ce fichier remplace le moteur `tanpura` existant ; aucun firmware n’est fourni ici.

Les trois presets facultatifs sont dans `presets/tanpura/`. Copier ce dossier dans `synth/` en mode disque USB de l’OP‑1 et éjecter proprement. Ils désactivent l’effet T3 et le LFO pour faciliter la comparaison. Les anciens presets gardent leur identité, mais les fonctions des commandes ont changé : utiliser de préférence ces nouveaux presets.

L’ADSR de T2 reste l’enveloppe finale, pour les notes au clavier comme celles du séquenceur. Pour un drone long, monter le sustain et allonger le release sur T2. La commande blanche règle les pertes/résonances internes ; le volume et la durée de note restent ceux de T2. Il n’y a pas de réverbération ajoutée après T2.

## Adaptations natives

La corde tourne à 44,1 kHz ; les banques additive et résonante tournent à 22,05 kHz avec reconstruction linéaire et coupure des partiels au-dessus de 9,9 kHz. Le corps natif utilise huit résonateurs par voix, contre 24 dans l’étude hors ligne. Le moteur reste mono et utilise les six voix du firmware. Ce port en virgule fixe n’est pas identique échantillon par échantillon à la preview sur ordinateur.

Le fichier est une release candidate destinée à l’essai sur ton instrument. La compilation et les tests mémoire/DSP/graphisme/chargement sont documentés dans `VALIDATION.md`. La charge maximale réelle et le résultat sonore sur ton OP‑1 restent à vérifier sur matériel.

## Recompiler

Avec le SDK officiel Hundekraft 3.3.2 et GCC Blackfin 13.3.0 :

```sh
python3 tools/generate-dsp.py
node tools/generate-atlas.cjs
python3 tools/build.py --sdk /chemin/hundekraft-3.3.2-source --toolchain-bin /chemin/bin
python3 tools/check.py
python3 tools/check-loader.py --sdk /chemin/hundekraft-3.3.2-source
```

Le résultat est `build/tanpura.knl`. `atlas.h` et les coefficients générés sont fournis ; aucune NAND, OTP ou reconstruction du firmware n’est nécessaire à cette compilation.

GPL‑3.0‑or‑later avec permission OP‑1 ; Kolam Maker par Olivier Giulieri sous MIT. Voir `NOTICE` et les deux licences.

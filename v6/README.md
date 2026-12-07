# Tanpura / Kolam — étude 06

## Comportement visuel

Le motif reste complet. Chaque note-on réellement confirmé par l'AudioWorklet pince un seul tronçon choisi dans le tracé. Seul ce tronçon est redessiné avec un déplacement transverse amorti ; ses extrémités, les autres tronçons et les points restent fixes. Aucun déplacement global du dessin, aucun dessin progressif, aucune modulation d'épaisseur. Les croisements aux extrémités restent les ancrages. Réduction des animations respectée.

Le changement de paramètres efface les anciennes excitations et remplace le motif complet par le nouveau motif complet. Jusqu'à six excitations locales peuvent coexister.

## Symétrie

Les masques de cellules et toutes les décisions de passage sont symétriques par réflexion horizontale et verticale. Les grilles carrées utilisent aussi les rotations et diagonales D4. Le potard Croisements retire des orbites complètes, depuis le pourtour vers le cœur, au lieu de modifier aléatoirement des passages isolés. Le compte réel est affiché, car le choix par orbites impose des pas de 2, 4 ou 8 selon la grille.

## Mapping essayé

Matrice / Pincement : densité, de 2 × 2 à 64 × 32.
Croisements / Jawari : centre tressé jusqu'aux boucles séparées, par groupes symétriques.
Silhouette / Corps : du losange au rectangle puis à la croix, via un masque symétrique de points.
Tension / Résonance : courbes ouvertes ou tendues, avec amplitude et amortissement de vibration locale liés au même réglage.

Le son WebAssembly est conservé. Il ne s'agit que d'un aperçu navigateur, sans .knl ni manipulation de l'émulateur ou d'un appareil.

## Validation

Tests de 45 configurations : symétrie des masques et des décisions H/V/croisement, couverture complète, fermeture de chaque circuit, grilles minimales/maximales. Test mathématique : les deux ancrages d'une corde ne bougent jamais, le milieu se déplace. Test Chrome réel : silhouettes rectangle/losange/croix, audio et note-on, vibration limitée à une région de 57 × 57 pixels du canevas 960 × 480 (344 pixels changés), aucune erreur JS, aucun débordement à 360 px. Captures inspectées.

Kolam Maker MIT, Olivier Giulieri : source et licence dans vendor/. Adaptateur conservant le correctif booléen de visite pour dépasser 255 circuits. Reconstruction : python3 tools/build-inline.py.

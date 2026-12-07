# Tanpura / Rangoli — étude 02

Aperçu interactif uniquement. Aucun .knl généré, aucun firmware ni instrument modifié.

Quatre commandes bipolaires -100..+100 : Pincement, Jawari, Corps, Résonance. Le centre retrouve la corde pincée de la première étude, enrichie d'une fine composante désaccordée et d'une résonance stéréo. Les extrêmes ouvrent des attaques lentes, des sous-harmoniques, une modulation en anneau, des amas inharmoniques et un réservoir de réverbération modulé. Tout son est déclenché par une note ; aucun cycle automatique. La synthèse et les effets sont des explorations sonores, pas une émulation validée d'un tanpura acoustique ou Radel.

Le dessin comporte huit courbes fermées réparties en quatre couleurs. Les intersections sont calculées puis dessinées avec alternance dessus/dessous. Les quatre réglages changent ensemble la géométrie ; le son apporte une respiration discrète. Réduction des animations respectée.

`rangoli-tanpura.html` contient le moteur WebAssembly et le processeur audio. `tools/inline-template.html` et `tools/inline.js` sont les sources éditables. Reconstruction : `sh tools/build-preview.sh`, puis `python3 tools/build-inline.py`.

Validation : 25 configurations audio (centre, 16 coins et huit extrêmes individuels), absence de son avant une note, sortie stéréo finie bornée, note-off et silence après Panic. Six voix simultanées vérifiées. Chrome isolé : activation AudioWorklet, notes, potards -100..100, changements de dessin et format 360 px sans débordement ; aucune erreur JavaScript observée. Captures inspectées. L'appréciation du timbre reste à faire à l'oreille par Nicolas.

La V1 est conservée dans le dossier parent. Cette étude navigateur utilise du calcul flottant et n'est pas qualifiée pour le processeur de l'OP-1. Code et dessin originaux GPL-3.0-or-later ; aucune ressource TE extraite.

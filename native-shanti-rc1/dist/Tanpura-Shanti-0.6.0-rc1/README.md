# Tanpura / Shanti — 0.6.0-rc1

Instrument pour OP-1 original, Hundekraft 3.3.2. Identifiant natif `tanpura`.
Le moteur passe des cordes pincées à une synthèse vocale A → AU → MM, avec six
voix indépendantes et une articulation lente propre à chaque note.

| Potard | Écran | Son |
|---|---|---|
| Bleu — Harmonie | Pyramide de riz bleu et compteur 0–99 | Densité harmonique, du son épuré à une matière plus riche |
| Vert — Corps | Matrice 1 / 3 / 5 / 7 / 9, cellules fixes | Corps du résonateur et battements discrets |
| Blanc — Bouche | Tracés, tressages et évidements du kolam | A à gauche, AU au centre, MM à droite |
| Rouge — Souffle | Om, lampe, diffusion et rémanence | Cordes à gauche, hybride au centre, chant animé à droite |

Le mouvement vocal interne apparaît dans le dernier quart du rouge et dure
environ 8,7 à 9,6 secondes par cycle. Il est indépendant pour chaque touche. Il n'automatise
pas les dessins : le kolam ne se reconstruit que lorsque son réglage change.
L'ADSR natif en T2 reste l'enveloppe de volume ; son sustain et son release
permettent de conserver une note pendant que les suivantes commencent. Le nombre
de points n'impose jamais un nombre de voix audio. Utiliser le mode POLY.

Les visuels de la RC2 sont conservés : courbes procédurales avec couverture sur
la grille native, pas fixe de 16 unités, réserve 9 × 9, points actifs verts et
réserve bleue, trait blanc, vraie fonte R246 pour HARMONY, PEACE et les chiffres.
La main et la lampe sont des vecteurs natifs. La farine est une pyramide fixe.
La fumée rouge reste dans sa bande et survit aux changements de kolam et de page.

## Huit presets

`cordes`, `harmonium`, `velours`, `vowel a`, `vowel au`, `vowel mm`, `aum`, `shanti`.
Aucun préfixe numérique. Les presets A/AU/MM servent à écouter les articulations
stables ; AUM et Shanti explorent les respirations lentes. L'effet T3 et le LFO T4
stock sont désactivés dans ces presets pour entendre le moteur lui-même. Les
réglages d'enveloppe sont inclus ; ils restent modifiables sur l'instrument.

La banque est dans `presets/tanpura/`. Ce sont des presets de synthé AIFC avec
métadonnées, sans sample audio. Le KNL est `tanpura.knl`. Le Workshop Hundekraft
peut recevoir le KNL et les presets par SysEx. Aucun firmware n'est inclus.
Les anciens presets restent lisibles mais produiront le nouveau moteur et le
nouveau mapping ; leur son ne sera pas identique à l'ancienne version.

Les maquettes stéréo précédentes comprenaient une ambiance de pièce ajoutée hors
ligne. Ce KNL utilise un moteur natif et les effets disponibles sur l'OP-1 ; les
maquettes ne constituent donc pas une promesse d'identité audio bit à bit.

Cette version a été envoyée par SysEx et son chargement sur l'OP-1 physique a
été vérifié après T1 et redémarrage. Les huit nouveaux presets sont présents,
les douze précédents conservés et le firmware inchangé. L'appréciation du son
et de la fluidité sur l'instrument reste à faire par l'utilisateur. Voir
VALIDATION.md et les rapports joints.

# Tanpura / Kolam v14 — quatre potards et clavier

Preview interactive uniquement, aucun KNL ni changement de firmware.

## Quatre commandes

Chaque potard bipolaire −100…+100 pilote simultanément un paramètre du moteur sonore restauré et un geste visuel :

1. Matrice / Pincement
2. Évitements / Jawari
3. Évidement / Corps
4. Détachement / Résonance

Tension est retirée de l'interface et fixée à zéro dans le tracé. Le format rectangulaire s'adapte automatiquement aux grandes matrices. Les familles Gouttes, Rotation et Ornements choisissent une composition de base ; leurs boutons remettent les quatre potards au centre (son Naturel). Le centre des potards retrouve donc le relevé de chaque famille. Évidement négatif densifie la trame ; positif la creuse. Détachement évolue autour du degré initial de la famille (déjà détaché dans Ornements), avec saturation aux limites ; son effet sonore et la durée de vibration continuent de suivre toute la course.

Les motifs de référence, points visibles, suppression des petits circuits isolés et validations géométriques de v13 sont conservés. Le dessin demeure complet en permanence.

## Audio et jeu

Le binaire engine.wasm est identique octet pour octet à v2 (SHA-256 2d4cc3b4fc150753fda06e7460c39c4c5360c1bb6b7f8beabcbeb560e1129bc0). Les quatre paramètres et les valeurs des presets Naturel, Aéré, Furie et Abysse sont repris, avec la chaîne gain 0,6 et compresseur de v7. Le processeur de v7 ajoute uniquement les notifications d'attaque à celui de v2 ; la synthèse n'a pas été remplacée.

Clavier tactile/souris sur 25 notes MIDI 48–72, clavier ordinateur A W S E D F T G Y H U J K et octaves Z/X. Les notes maintenues ont leur note-off ; Silence, perte de focus et onglet masqué déclenchent Panic. Pas de séquence automatique. Activation du son par geste utilisateur, jamais au chargement.

## Vibration

Chaque notification d'attaque audio excite un tronçon diagonal local. Six excitations au maximum, décroissance sur 1,8 s, bouts et milieu du tronçon ancrés. Amplitude bornée par la distance aux points. Tous les autres tronçons sont redessinés à leurs coordonnées d'origine, sans effacement noir ni dessin progressif. Les points sont redessinés en dernier aux mêmes coordonnées. La préférence de réduction des animations désactive les vibrations.

## Vérifications

- 75 configurations visuelles : centres, extrêmes individuels et 16 coins des quatre commandes, dans les trois familles ; contrôle numérique de l'enroulement, du non-contact, absence de petites boucles isolées et de chaînes ondulées.
- Chrome : quatre ranges, 25 touches, sortie audio non nulle après une note (RMS environ 0,027), silence initial et Panic.
- Coordonnées du motif inchangées pendant les notes ; pixels des points identiques ; image complète strictement retrouvée après extinction de la vibration.
- Presets sonores et familles fonctionnels, clavier physique et accord vérifiés, mise en page à 340 px sans débordement, aucune erreur JavaScript observée. Timbre à apprécier à l'oreille par l'utilisateur.

Moteur sonore original des prototypes : GPL-3.0-or-later selon la notice v2 ; sources conservées dans ../v2/src. Kolam Maker MIT, Olivier Giulieri ; licence préservée dans vendor. Validation numérique du dessin, sans certification exhaustive des règles traditionnelles.

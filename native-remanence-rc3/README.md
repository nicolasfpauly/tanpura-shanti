# Tanpura / Kolam — Rémanence 0.4.0-rc3

KNL pour OP-1 original, Hundekraft 3.3.2. Mise à jour du moteur uniquement : les presets déjà présents et le firmware sont conservés.

## Visuel

- Le kolam est toujours entièrement dessiné, blanc à pleine intensité avec anticrénelage. Seuls les points actifs sont bleus ; tous les autres sont noirs.
- Rouge −100 : aucune poudre. Rouge 0 : petite rémanence rouge. Rouge +100 : rémanence rouge abondante et prolongée. Le rouge ne recolore ni le kolam ni ses points.
- Le nouveau dessin apparaît immédiatement. La poudre de l'ancien dessin conserve sa position et son âge, puis se dissipe. Aucun fondu entre kolams.
- Les 177 éléments du catalogue sont préparés en petits blocs de pixels ; tourner un potard ne recalcule plus les courbes. Le trait blanc et les points bleus sont mis en cache pour la dalle. Modifier le rouge ne reconstruit pas ce cache.
- Bleu : taille 1/3/5/7/9, cellules carrées, pas fixe 16. Vert : tressages. Blanc : espaces, cadre, satellites. Espaces protégés conservés.

## Audio

Six cordes indépendantes, chacune avec une attaque neuve, sans réinitialiser les autres. Gain général relevé de 6 dB avant réserve polyphonique et compression douce des fortes crêtes. Le pincement reste plus présent au début des nappes. Les accords de quatre voix ou plus utilisent moins de partiels aigus pour réduire le calcul. L'enveloppe finale demeure celle de T2 ; les mappings sonores restent en place.

## Fichiers

`tanpura.knl` est le moteur. `source/` contient les sources, le générateur de blocs et son rendu géométrique de référence. `validation/` contient les résultats locaux. Aucun firmware, SDK, mémoire d'instrument ou nouveau preset n'est inclus.

Les captures et temps de calcul locaux ne constituent pas une mesure de fluidité sur l'OP-1. Voir VALIDATION.md pour la distinction entre tests et installation physique.

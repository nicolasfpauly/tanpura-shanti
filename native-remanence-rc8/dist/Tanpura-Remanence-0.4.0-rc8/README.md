# Tanpura / Kolam — Fumée démoscène 0.4.0-rc8

OP-1 original / Hundekraft 3.3.2. Moteur uniquement ; firmware et presets conservés.

Tout le kolam est blanc : centre, cadre et satellites. La brosse précalculée est légèrement épaissie (seuil 288 → 320), sans changer les tracés ni les espaces réservés. Les points actifs sont bleus, sur 3 × 3 pixels logiques au lieu de 2 × 2. Tous les autres emplacements de la grille sont explicitement noirs, même devant le voile. Ces points inactifs ne sont ni des sources ni des obstacles de la simulation : la fumée évolue derrière le masque noir.

BLEU : taille 1/3/5/7/9 et ampleur du nuage sonore. VERT : tressage et désaccord/battements. BLANC : espaces/cadre/satellites et timbre plus aéré. ROUGE : résonance et rémanence rouge. Les courses audio bleue et blanche sont inversées par rapport à RC7 ; le moteur sonore, ses six voix indépendantes, son gain et l'enveloppe T2 sont conservés.

La fumée utilise exactement 96 × 48 cellules de densité, soit 64 % de cellules en moins. Trois voisins de transport sont calculés au démarrage ; une multiplication par cellule et des additions suffisent ensuite pour la dérive. Le petit champ tourne doucement avec une brise lente. L'émission suit les attaques, les voix et le niveau sonore, avec une montée douce. Aucune particule, aucun grain. Le voile reste toujours rouge ; le kolam reste toujours blanc.

Les changements de dessin ne réinitialisent pas la fumée. Retour de page et accords conservent l'historique. La peinture réunit les plages verticales et écrit deux pixels à la fois lorsque possible. Les cibles du fond s'adaptent à la polyphonie et à la pression audio. Les points noirs sont des petites découpes volontaires pour l'essai demandé.

`tanpura.knl` : moteur. `source/` : sources. `validation/` : tests, captures locales et journal SysEx. Aucun firmware, SDK, mémoire d'instrument ni nouveau preset. Les mesures Mac ne constituent pas une mesure de fluidité physique sur l'OP-1.

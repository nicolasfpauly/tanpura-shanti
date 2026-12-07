# Validation — 0.4.0-rc8

## Géométrie et couleurs

Banc C sous AddressSanitizer et UndefinedBehaviorSanitizer réussi. Les 177 formes utilisent les mêmes chemins, avec une brosse légèrement épaissie. Écart de quantification maximal 8/255 face au nouveau raster de référence. 20 955 combinaisons et 11 880 caches sur les panneaux 320/376/400 vérifiés, sans contact entre composants. Plus grand cache : 13 945 / 20 480 écritures. Matrices impaires, pas fixe 16, cadrage et marges conservés.

Couleur blanche de tous les tracés, points actifs bleus de 3 × 3 pixels logiques, points inactifs noirs vérifiés par lecture des pixels sur trois panneaux et trois niveaux du rouge, y compris sous la fumée. Les points inactifs masquent le fond sans modifier son écoulement.

## Fumée 96 × 48

4608 cellules contre 12800, soit −64 %. Voisins précalculés, transport convexe à trois taps, zéro en bordure ; une multiplication par cellule. Aucun grain ni particule. Émission interpolée vers la source plutôt qu'addition saturante, palette rouge linéaire, décroissance et brise lentes. L'enveloppe visuelle et le niveau sonore commandent l'émission ; le nombre de voix ne multiplie pas la taille du champ.

Historique conservé bit pour bit aux changements de motif et aux rechargements de page. Aucun calcul de peinture sur la page d'enregistrement ; une seule étape au retour. Extinction complète, rectangles continus, champ très dense qui reste visible et pixels de fumée exclusivement rouges vérifiés. Stress de six notes avec changements de motifs réussi. Les cibles douces de peinture sont 58 000 / 42 000 / 28 000 pixels selon la charge, avec exception pour une plage très dense afin d'éviter une extinction globale.

Comparatif local archivé dans powder-cost-validation.json : RC8 environ 51 µs/image contre RC7 68 µs dans le scénario testé sur Mac. Le nombre d'écritures augmente légèrement avec le trait et les points épaissis ; la réduction du calcul de simulation ne garantit pas le même gain sur Blackfin. Aucune mesure FPS physique revendiquée.

## Son et chargeur

RC8 identique bit pour bit à RC7 lorsque les commandes physiques bleue et blanche sont complémentées : cinq positions, une/quatre/six voix. Les seuls changements DSP concernent ces deux courses, afin d'associer bleu positif à un nuage plus large et blanc positif à un son plus aéré. Accords de quatre/six cordes et octaves : attaques indépendantes, voix qui continuent à sonner et absence d'écrêtage dans les cas testés. Native T2 ADSR et gain conservés.

Chargeur C officiel : CRC et relocalisations comparés à Python à deux adresses. Détails exacts du KNL dans loader-report.json et SHA256SUMS.txt. Les captures sont produites par le rendu C sur Mac, sans prétention de capture matérielle.

## Installation

État de transfert et vérification après redémarrage dans sysex-transfer.json. Ne pas confondre paquet construit, KNL reçu et moteur effectivement chargé.

RC8 reçue et contrôlée par SysEx, T1 appliqué puis chargement confirmé après redémarrage : `0.4.0-rc8`, `loaded`, 94 424 octets, CRC d'en-tête `ff684535`. SHA-256 : `c0f49fdf910b79122aa5960bd6df00aac1fac1d3aaebaf35c293f9b132e4a0dc`. Les douze presets sont identiques avant/après ; CRC core `9545985d` inchangé. Aucun firmware ni preset envoyé. La fluidité perçue sur l'instrument reste à évaluer en jouant.

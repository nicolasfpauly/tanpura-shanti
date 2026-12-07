# Validation — 0.2.0-rc2

## Compilation et chargeur

Compilation native BF524 avec le SDK officiel Hundekraft 3.3.2 / GCC Blackfin 13.3.0. Identité `tanpura` conservée. Le KNL est accepté par le chargeur C du SDK : CRC, sections et relocalisations vérifiés. Les images relocalisées C et Python sont identiques aux bases 0x00404000 et 0x01e80000. Imports limités à `op1_engine_knob_steps` et `op1_screen_hash`.

Le flag est 0x40 (`sum_block`) ; `own_envelope` est absent, `finished` et le callback privé `note_off` sont nuls. T2 applique donc son ADSR après la synthèse. Le callback de bus ne traite pas le son et n’ajoute pas de queue après l’ADSR.

Voir `validation/loader-report.json` pour les tailles et le SHA‑256 du fichier livré.

## Audio et mémoire

Banc C sous AddressSanitizer et UndefinedBehaviorSanitizer : commandes à −100/0/+100, une et six voix, trajets de commandes mixtes, réattributions répétées, notes de 24 Hz et 7 kHz. Pas d’erreur de mémoire ni de comportement indéfini détecté ; les marqueurs de vtable restent intacts et les accords du banc ne saturent pas le bus.

La multiplication Q15 optimisée est comparée à son expression 64 bits sur 100 000 paires déterministes. Le DSP utilise des entiers, des tables et des allocations statiques. Les banques modale et résonante tournent à demi-fréquence avec reconstruction linéaire ; la corde reste à 44,1 kHz. Le corps utilise huit résonateurs par voix. Ce sont des adaptations pour l’OP‑1 : le port n’est pas identique à la preview 64 bits échantillon par échantillon.

Les tests hôte ne simulent pas le mixage, l’ADSR, les effets et les délais du firmware complet. Ils ne mesurent pas les échéances audio sur le processeur réel. Le gain à six voix et la fluidité combinée audio/graphique doivent encore être évalués sur ton OP‑1.

## Visuel

3 960 combinaisons de commandes, 519 compositions distinctes, 222 composants stockés. La génération vient du worker exact de la preview v31, y compris les décisions de miroirs : cinq tracés, quatre compositions, même grille fixe et mêmes masques. Les contrôles de génération rejettent les vagues de miroirs consécutifs et les anneaux isolés. 72 compositions représentatives passent le contrôle géométrique de la preview.

Le traceur C parcourt les 519 compositions ; chacune couvre exactement quatre passages par point, avec des circuits fermés. Tous les points restent sur la même grille de pas 14, dans les bornes du canevas. Les trois formats de dalle 320×156, 376×188 et 400×198 passent les contrôles de mémoire ; l’échelle est uniforme entre x et y.

Les images et trajets sont calculés dans un cache à 320×160. Le trait nominal est d’un pixel logique, avec anticrénelage et grain stable, à 40 % au repos. Les traînées indépendantes montent progressivement et s’éteignent au bout de 3,2 s maximum. Le test vérifie le retour exact à l’image de repos et la stabilité des points. Les transitions utilisent 16 seuils de remplacement, sans mélange alpha plein écran. Les captures fournies sont celles du code C hôte, pas des captures matérielles.

## Presets

Trois presets AIFC originaux : `net`, `tanpura`, `nuage`. Métadonnées, nom de moteur, limites de commandes et lecture après écriture vérifiés. Effet T3 et LFO désactivés. L’import et l’écoute sur l’instrument restent à essayer.

## Émulation et matériel

Le résultat de la tentative d’émulation complète est consigné dans `validation/emulator-status.txt`. Il ne remplace pas une vérification matérielle. Aucun OP‑1 physique n’a été modifié et aucun transfert SysEx n’a été lancé pour cette version.

Aucun firmware, NAND, OTP, base de données ou autre donnée personnelle n’est distribué dans le paquet.

## Comparaison de fluidité avec rc1

Les 519 images de grain de base sont identiques octet par octet au rendu rc1. Les trois WAV du banc audio sont identiques à ceux de rc1 aux positions −100/0/+100. Les fichiers DSP et coefficients sont inchangés.

Le nouveau rendu parcourt au maximum 7 828 pixels d’encre par motif (cache de 8 192), puis uniquement les fenêtres d’arc actives pour la lumière. Les phases de transition sont hachées indépendamment des pas temporels de l’animation. Les 51 comparaisons de raster sparse/dense couvrent 17 phases sur les trois dalles et sont identiques. Les trames record n’exécutent pas le peintre, et l’interruption d’une transition conserve l’image composite courante.

Le benchmark comparatif est construit avec le même compilateur/optimisation pour rc1 et rc2. Les rapports `performance.json` et `benchmark-*.txt` donnent les mesures sur ce Mac : gain de 3,8× à 4,75×, hors OS/audio/firmware. Ces ratios ne prouvent pas une cadence physique. Aucun FPS matériel n’est revendiqué.

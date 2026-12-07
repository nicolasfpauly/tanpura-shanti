# Validation — Tanpura M5 0.1.0-rc2

Cible de compilation : **Hundekraft 3.3.2 / OP-1 original**.

## Compilation et chargement du format KNL — réussis

- Packer et en-têtes officiels du SDK 3.3.2, archive SHA-256 vérifiée.
- GCC Blackfin 13.3.0, BF524, calcul entier, aucune dépendance au moteur WebAssembly.
- Le chargeur **C officiel** accepte le fichier, son CRC, ses sections et ses deux imports (`op1_engine_shift`, `op1_screen_hash`). Les callbacks note-on, render et bus se trouvent dans le code du plugin. Les callbacks de note-off et de fin privée sont nuls. Le flag est uniquement `KN_FLAG_SUM` (64), sans `KN_FLAG_OWN_ENV`.
- Relocalisation aux bases `0x00404000` et `0x01e80000` : image obtenue identique octet par octet à celle du chargeur Python de référence ; les stubs d’appels lointains sont inclus lorsque nécessaires.
- Fichier : 261 200 octets ; image résidente : 548 236 octets, plus au plus quelques stubs d’appels. Aucun buffer alloué pendant le jeu.
- Les objets de voix natifs de 36 octets ne sont jamais écrits : les états DSP vivent dans la mémoire du plugin.

## ADSR T2 — délégation native vérifiée dans le fichier

Le défaut de la rc1 était explicite : `own_envelope: true` faisait emprunter la voie d’enveloppe privée du SDK. En rc2 ce flag est absent et le callback `finished` est nul. Le code officiel `kn_boot.c` enregistre alors un callback d’enveloppe privée nul ; `kn_engine_adsr` de `dispatcher.c` rend `-1` et laisse fonctionner le bloc ADSR standard de R246. La libération privée à la remontée de touche et la double application de vélocité ont été retirées. La décroissance physique des cordes et de la couche d’oscillateurs reste un élément du timbre.

Le chargeur C du SDK vérifie ce contrat dans le fichier compilé : flags à 64 et callbacks de note-off / fin privée à zéro. La courbe ADSR du vrai firmware n’est pas simulée dans les WAV du banc hôte. Son action et l’écoute restent à confirmer sur matériel. La réverbération en aval peut prolonger la sortie après la fin de l’enveloppe des voix.

## Géométrie et DSP sur ordinateur — réussis

Voir les rapports dans `validation/`. Tous les contrôles C passent sous AddressSanitizer et UndefinedBehaviorSanitizer :

- 16 830 combinaisons M5 générées ; 3 750 topologies distinctes ; pas de vagues de miroirs consécutifs ni d’anneaux isolés dans cet atlas.
- Retracé natif de toutes les topologies : couverture complète de quatre segments par point actif ; pas de sortie de grille.
- 102 contrôles des courbes réelles : boucles fermées, enroulement autour de chaque point actif, distance entre points et traits.
- Trois géométries de dalle : 320 × 160, 376 × 188, 400 × 200 ; rendu centré dans l’espace logique 320 × 160.
- Six voix, extrêmes -100/+100, notes graves/aiguës, changements de paramètres et réattributions répétées des voix ; pas d’erreur mémoire ni d’arithmétique indéfinie détectée.
- Pics du bus à six voix : 4 038 pour les réglages négatifs et 7 243 pour les réglages positifs, sur une échelle de 32 767. Ces chiffres ne remplacent pas une mesure des délais DSP sur Blackfin.
- Vibration : seuls quelques pixels autour d’un tronçon changent ; les points restent fixes et le motif complet demeure affiché.

## Émulation complète — non validée

Une copie NAND et un firmware de test local issu du SDK ont été préparés séparément. Le banc n’a pas produit de framebuffer exploitable : le lancement direct du LDR a signalé des défauts d’initialisation et le démarrage de la copie NAND n’a fourni aucune image complète. Ce résultat ne démontre ni le fonctionnement ni un défaut du plugin en firmware réel. Aucun test complet du plugin à l’écran ou de son audio dans l’émulateur n’est revendiqué.

Les images `kolam-*.png` du paquet viennent du **moteur C sous le banc hôte**, pas de captures de l’émulateur. Les fichiers WAV sont également des sorties du banc logiciel.

## Matériel — à faire par Nicolas

Le fichier est une première candidate de test, pas une version validée sur instrument. Vérifier le chargement, le son au centre et aux extrêmes, les accords, les trois familles avec Shift + bleu, la sauvegarde/relecture d’un preset et les vibrations locales. La charge DSP réelle et la compatibilité avec un cœur 3.4 beta ne sont pas mesurées ici.

Aucun firmware, NAND, OTP, base de données d’instrument ou fichier personnel n’est inclus. Aucun périphérique physique n’a été modifié.

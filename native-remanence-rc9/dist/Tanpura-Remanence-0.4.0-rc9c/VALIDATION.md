# Validation — 0.4.0-rc9c

## Polyphonie et budget audio

Le C DSP a été compilé avec le compilateur Blackfin du SDK et exécuté dans l'interpréteur d'instructions public op1emu/bfin_sim, commit 9535b7ef5bb0a49ac554603c343eb3b339942ce0. Ce test exécute les instructions du binaire, mais ne modélise pas les temps de cache / SDRAM du matériel ni le reste du callback. Ses durées sont des bornes basses, pas une mesure FPS ni une validation physique.

Six voix, commandes au centre : RC8 environ 1 005 290 cycles par bloc ; RC9 environ 283 797, soit environ −72 %. La fenêtre physique documentée par le SDK vaut 580 499 cycles. Le moteur RC8 dépasse déjà cette fenêtre avec trois voix, sans compter le core. Les trois positions extrêmes / centrale et une à six voix sont archivées dans blackfin-native-remanence-rc8.json et blackfin-native-remanence-rc9.json.

Le code réel de protection du SDK, kn_shed.c, a été compilé dans un banc avec le coût mesuré et une réserve de 100 000 cycles pour le reste du callback : cinq voix coupées dans le cas RC8 à six voix, zéro dans le cas RC9. Cette réserve est un scénario de test explicite, pas une mesure de l'instrument. Le test ne garantit pas six voix avec tous les effets tiers et toutes les charges possibles.

Le test sonore progressif emploie le DSP réel et une enveloppe de banc appliquée après chaque voix : C3, G3, Eb4, Bb4 aux secondes 0/2/4/6, puis relâchements aux secondes 8/10/12/14. Le rapport d'énergie du do après / avant l'ajout du sol vaut 1,0474 ; sa queue reste non nulle après relâchement. Pic de bus 9231, aucun échantillon écrêté. Les accords simultanés de quatre et six notes et les octaves passent aussi, avec des attaques indépendantes. Le premier mot des objets de voix du firmware reste intact. Le compactage de l'état des voix n'a changé aucun octet de cet extrait sonore.

Le contrat T2 natif reste inchangé : flags KNL 64 (sum_block), aucun own_envelope. Le navigateur remplace seulement VoiceCtl et l'enveloppe post-voix pour les essais hors firmware.

## Géométrie, couleurs et mémoire

Banc C AddressSanitizer + UndefinedBehaviorSanitizer réussi. 177 formes de référence, écart maximal de couverture quantifiée 8/255 ; 20 955 combinaisons et 11 880 caches sur les panneaux 320/376/400. Les tracés et les espaces réservés ne changent pas. Trait nominal de 4 pixels conforme à la dernière référence, tous les traits blancs. Disques anticrénelés sur 6 × 6 pixels, sans pixels de coin noirs. Disques verts au centre, bleus ailleurs ; aucun pixel noir ajouté par le cache de premier plan. Le plus grand cache contient 31 945 entrées sur 49 152.

La conversion rapide d'un offset raster en ligne est vérifiée exhaustivement sur les 51 200 pixels. Les sources du feedback sont uniquement l'encre du dessin et le Om, jamais les points colorés. Historique conservé bit pour bit pendant un changement de dessin ou un rechargement de page. Aucune peinture sur la page d'enregistrement ; reprise d'une seule unité de travail au retour, sans rattrapage illimité.

Le fond 240 × 120 est double-bufferisé. Deux moitiés d'advection et une étape de cache forment une image terminée. Le cache stocke des plages verticales compactes sur 32 bits, au maximum une par cellule. Le rouge recolore ces plages sans recalcul de champ. Les cibles souples de pixels restent 58 000 / 42 000 / 28 000 selon la charge ; une grande plage uniforme peut dépasser la cible pour éviter une extinction globale. Ce cas est testé. Toutes les couleurs de fond sont exclusivement rouges. La rémanence existe aussi au repos lorsque le rouge est positif, et s'efface à −100.

## Budget visuel

Le banc Blackfin utilise le vrai C du rendu, un panneau 400 × 198 et un champ lisse couvrant l'écran. Il exclut le coût des imports du core et les attentes de mémoire. Les valeurs détaillées sont dans blackfin-graphics.json. Avant l'optimisation de cette session : changement de motif rouge coupé ≈18,37 millions de cycles et rouge maximum ≈24,68 millions ; image conservée rouge maximum ≈6,49 millions. Les divisions répétées et le recalcul complet du fond ont été remplacés par des produits exacts, des sources d'encre précalculées et des travaux répartis. Avec le trait final de 4 pixels et les points de 6 pixels, le changement coûte environ 3,47 millions de cycles sans fond et 6,50 millions au rouge maximum ; une image conservée au rouge maximum environ 3,02 millions. Les temps de Mac, rapportés séparément, ne sont pas des FPS physiques.

## Navigateur

Le même DSP / rendu C est compilé en WebAssembly. La preview isolée a démarré, six notes ont été tenues simultanément et le changement du bleu a modifié la commande. Les captures et le rapport décrivent les largeurs testées et les exceptions JavaScript. Le lecteur du navigateur ne remplace pas les protections de charge du firmware ; c'est la raison des tests Blackfin séparés.

## Émulateur complet et installation

L'émulateur OP-1 a démarré une copie isolée de NAND avec le core 3.3.2 et le KNL. Le nouveau dessin et les réactions aux touches ont été observés. Le core de cet environnement affiche toutefois « Decimator kept: firmware differs » lors de la vérification de son patch L1 ; il conserve alors le décimateur d'origine. Cette limite empêche de présenter cette session comme une validation matérielle du chemin audio complet. Les journaux / captures finales précisent le binaire testé.

L'image NAND de référence et l'OTP originaux n'ont pas été modifiés ; seuls des fichiers de travail isolés ont été créés. Ces fichiers privés ne sont pas livrés. L'OP-1 physique est débranché : RC9 n'a pas été envoyée et aucun preset ni firmware n'a été changé. Les rapports du chargeur C officiel valident CRC et relocalisations à deux adresses, sans remplacer un essai physique.

## Binaire final

KNL : 104236 octets ; SHA-256 `6479a7baa9e2b2ee8420185841efc56d0d63904e7515fbad74f9d0c413fef09d` ; CRC32 `1765396882`. L’émulateur complet a effectué six appuis successifs et un aller-retour T2 / T1 / séquenceur / synthé, puis six relâchements, avant une sortie normale. Les captures sont celles de ce même SHA-256. La preview passe aussi à une fenêtre de 320 pixels, sans débordement ni exception JavaScript. Aucun transfert matériel n’a été tenté.

## Ajustement de contraste RC9b

Le champ de rémanence et les états audio sont inchangés. Une couronne extérieure de deux unités logiques, précalculée au chargement, atténue les échos rouges autour du Om au rendu seulement. Les points bleus passent de RGB565 0x4cff à 0x2b11 ; les verts et le blanc sont inchangés. Le banc C avec sanitizers vérifie la couronne, la conservation du champ et les couleurs. Les mesures Blackfin et la capture de l’émulateur complet ci-dessus décrivent la base RC9 ; cette retouche de contraste n’a pas été rejouée dans l’émulateur complet.

Binaire RC9b : 104488 octets, SHA-256 `07d794c365a88be0e62d42a08db2eb3525885626e156d59bd1c5dc98c82102eb`. Le module WebAssembly mis à jour a été initialisé, animé au repos puis avec six voix sans erreur. Aucun changement audio ni envoi matériel.

RC9c : points actifs du cadre et des satellites blancs, centre vert, grille restante bleue. Même taille et couverture anticrénelée ; même son et même rémanence. Couleurs vérifiées sur les panneaux 320 / 376 / 400 par le banc C. Le binaire courant est décrit dans loader-report.json.

## Installation physique RC9c

KNL de 104 500 octets transmis et CRC contrôlé par l’OP-1, puis T1 physique et redémarrage. L’inventaire SysEx confirme `0.4.0-rc9c` / CRC en-tête `3c9fd600` / `loaded`. Core CRC `9545985d` inchangé, mêmes douze presets Tanpura. Seul `plugins/tanpura.knl` a été transmis. Ceci vérifie installation et chargement ; le ressenti sonore et la fluidité réels restent à tester en jouant. Voir sysex-transfer.json.

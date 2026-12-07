# Validation — 0.3.0-rc1

Le banc du vrai code C est compilé sous ASan/UBSan. Il vérifie les 2 032 composants préparés depuis le worker v35, les 201 positions du vert avec cadre et satellites, les circuits complets, la grille fixe de 16 et les limites d’écriture sur les trois panneaux. Les captures proviennent du raster C hôte.

Le moiré évolue dans le temps avec des voix tenues ; les points restent fixes et blancs. Le champ retombe au repos. Le rouge applique sa palette et la vibration locale. Les trames de contrôle non affichées évitent le peintre. Le benchmark hôte donne des microsecondes sur ce Mac, pas des FPS réels sur l’OP-1.

Le DSP est le code de la preview v35, remappé pour quatre paramètres. Les essais couvrent une et six voix, les extrêmes de chaque commande et l’absence d’erreurs mémoire ou de comportement indéfini. T2 est conservé : flag sum_block 0x40, sans own_envelope et sans callback privé note_off.

Le chargeur C officiel valide le CRC et les sections. Sa relocalisation concorde avec celle de Python à deux adresses. Voir loader-report.json pour les tailles, imports et SHA-256 du KNL final.

Les quatre presets AIFC sont relus après écriture et leur moteur/commandes vérifiés. Le transfert ajoute un journal séparé de réception et de vérification. Le port graphique natif utilise une grille optique plus petite que la preview afin de borner son coût. Aucune émulation complète ou cadence matérielle n’est revendiquée.

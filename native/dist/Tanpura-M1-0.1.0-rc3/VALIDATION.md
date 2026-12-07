# Validation — Tanpura M1 0.1.0-rc3

## Compilation / format KNL

SDK Hundekraft 3.3.2 vérifié, compilateur Blackfin GCC 13.3.0 BF524. Fichier de 96,960 octets, image résidente de 500,248 octets plus quelques stubs d’appels. Aucun calcul flottant ni allocation pendant le jeu. Le chargeur C officiel accepte le CRC et les sections ; sa relocalisation est identique au chargeur Python aux bases 0x00404000 et 0x01e80000. Les seuls imports sont `op1_engine_knob_steps` et `op1_screen_hash`.

## Audio / ADSR

Le flag KN_FLAG_OWN_ENV est absent, le callback de fin privée est nul et le callback note-off privé est nul : R246 utilise T2 pour le volume et la libération des voix. L’algorithme de voix rc1 et son gain ont été restaurés, avec résonance fixée au centre et sans arrêt anticipé des voix.

Trois essais de notes tenues, à réglages identiques et résonance centrale, donnent zéro différence d’échantillons avant ADSR entre rc1 et rc3. Cette mesure ne vérifie pas l’ADSR réel ni l’écoute de la sortie complète sur matériel. La différence sonore signalée entre rc1 et rc2 n’est donc pas présentée comme définitivement diagnostiquée. Les fichiers de comparaison sont dans validation/.

Les tests C passent sous AddressSanitizer et UndefinedBehaviorSanitizer : six voix, paramètres extrêmes, réattributions répétées, 24 Hz / 7 kHz et vtables intactes. Les WAV du banc hôte sont à gain plein, sans simulation du contour ADSR du firmware. Le rouge ne participe ni aux coefficients de voix ni au bus de réverbération.

## Graphisme

14,739 combinaisons de commandes, 1,512 masques distincts. Tous sont retracés en C : quatre segments par point actif. Tous les croisements internes restent CROSS ; il n’y a aucun miroir d’évitement, ni vague de miroirs consécutifs. Les masques de points peuvent former plusieurs îlots, selon le détachement.

51 contrôles géométriques de courbes : circuits fermés, points entourés et absence de contact. Maximum 20 colonnes × 10 lignes ; les grilles 12×7 et 10×10 sont incluses. Les dalles 320×156, 376×188 et 400×198 sont vérifiées en mémoire. Au réglage de matrice maximal sur le banc 320×156, le trait occupe x=5..314 et y=6..149, soit 96,6 % × 91,7 % de la surface : centré et sans bord touché.

Les points restent fixes lors des vibrations. Trois tronçons ondulent au repos, quatre par attaque ; seuls les petits rectangles animés sont redessinés sur une image statique en cache. Cela limite le travail graphique, mais le débit réel sur Blackfin reste à mesurer sur l’OP-1.

## Émulation complète / matériel

Aucune nouvelle réussite en émulation complète n’est revendiquée. Le banc NAND antérieur ne produisait pas d’image exploitable. Les preuves graphiques sont issues du rendu C hôte et les preuves DSP de tests logiciels. La rc2 répondait bien à T2 selon le retour de Nicolas ; la rc3 reste à essayer sur l’instrument pour le timbre et la fluidité. Aucun OP-1 physique n’a été modifié par l’assistant.

Aucun firmware, NAND, OTP, base de données ou fichier personnel n’est distribué.

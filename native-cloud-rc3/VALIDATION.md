# Validation — 0.2.0-rc3

Compilation BF524 / SDK Hundekraft 3.3.2, GCC Blackfin 13.3.0. Le chargeur C officiel accepte le CRC, les sections et les relocalisations ; les images C et Python sont identiques à deux adresses. Flag `sum_block` 0x40, sans `own_envelope` ; T2 garde son ADSR final.

## Audio inchangé

Les quatre fichiers DSP/coefficient sont identiques à rc2. Les trois WAV du banc, aux positions −100, 0 et +100, sont identiques octet par octet aux références rc2. Les trois presets `net`, `tanpura`, `nuage` sont identiques, y compris leur ADSR. Le banc ASan/UBSan couvre une et six voix, les commandes mixtes, les réattributions et les fréquences extrêmes. Le fichier objet contient des chemins de compilation différents ; ce n’est pas un changement du code source sonore.

## Visuel

Pas fixe de 16, centre/cadre/ornements limités à 9×9, losange à 7×7, satellites à x=48 et x=272. Les marches de la preview v34 changent uniquement des groupes de décisions symétriques. Les banques sont préparées hors ligne, sans recherche au runtime. Le vert utilise 127 crans physiques (limite SDK), adressant les variantes réparties dans les cinq familles.

Le banc C vérifie les 6 771 composants distincts : circuits fermés, quatre segments par point, coordonnées sur la grille. Il teste les 804 variantes denses avec satellites et les crans voisins du vert. La génération reprend les contrôles de symétrie, de gouttes, d’entrelacs et de rejet des petites boucles isolées de la preview ; 36 configurations représentatives repassent le contrôle géométrique numérique.

La projection suit le nombre de lignes du panneau, et non le nombre de lignes du raster mémoire. Un raster mémoire de 400 lignes est testé avec les trois dalles 320/376/400. Les bornes d’écriture, les marges équilibrées, l’échelle uniforme et les phases de transition sont contrôlées sous ASan/UBSan. Voir raster-validation.txt pour les mesures.

Le rendu garde le trait complet, le grain à 40 %, les points fixes, les traînées indépendantes et les transitions en 16 phases de rc2. Les contrôles vérifient l’extinction et le retour à l’image de repos.

## Limites et transfert

Les captures PPM proviennent du vrai code C compilé sur le Mac. Elles ne sont pas des captures de la dalle physique. L’émulation complète n’est pas validée pour cette version et aucun FPS matériel n’est revendiqué. Le journal SysEx, créé lors du transfert, distingue les fichiers reçus, leur application par T1 et leur relecture après redémarrage. Aucun firmware n’est fourni ou envoyé.

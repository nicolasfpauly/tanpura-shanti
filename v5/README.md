# Tanpura / Kolam — points et cadrage rectangulaire (V5)

Les quatre commandes et le moteur sonore de la V4 sont conservés. Le kolam est toujours entièrement dessiné. Les points de chaque cellule sont ajoutés sur une couche distincte : ils restent fixes lorsque le trait vibre légèrement avec le son.

Le potard Matrice choisit le nombre de colonnes (2..64). Les lignes suivent le format horizontal de l'écran : max(2, round(colonnes/2)). Le réglage central est donc 7 × 4 ; le maximum est 64 × 32. Le carré 2 × 2 reste disponible à l'extrémité basse.

Le cadrage utilise une seule échelle pour les deux axes, dans un espace utile de 304 × 144 centré en (160,80). Les cellules restent carrées et les points sont équidistants : le rectangle provient du nombre de colonnes/lignes, pas d'un étirement graphique. Les grandes matrices occupent environ 288 × 144 de l'écran 320 × 160.

Le compteur rapporte les colonnes, lignes, points, boucles et croisements réels. La couverture exige 4*colonnes*lignes segments ; tous les circuits restent fermés. Le rendu se remplace intégralement après calcul, sans tracé progressif.

Vérifications : grilles 2 × 2, 7 × 4 et 64 × 32 ; coordonnées et compte des points ; couverture complète et chemins fermés ; échelle uniforme et marges. Chrome : point blanc visible à la position attendue (pixel 255/255/255), rectangle maximal, activation audio et note, aucune erreur JS, aucun débordement à 360 px. Capture rectangle-dots.png inspectée.

Sources Kolam Maker MIT et licence conservées dans vendor/. Aucun .knl ni modification de firmware ; cette version reste un aperçu navigateur. Reconstruction : python3 tools/build-inline.py.

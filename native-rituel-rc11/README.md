# Tanpura / Rituel + Réserve — 0.5.0-rc2

Original OP‑1 / Hundekraft 3.3.2. Correction de la RC1 : vrai moteur de texte R246, courbes calculées sur la grille native et fumée ascendante.

- HARMONY : 0 à 99, avec exactement cette quantité de grains dans la pyramide fixe. Le compteur, le libellé et le bol sont alignés sur le même axe ; les chiffres gardent une marge basse.
- Vert : matrices 1 / 3 / 5 / 7 / 9, cellules carrées au pas fixe de 16 unités et réserve bleue 9 × 9.
- Blanc : parcours de gouttes et d’entrelacs, avec les évidements de la preview validée. La topologie reste celle du générateur de référence.
- Rouge : flamme, Om, traînées ascendantes jusqu’en haut et diffusion autour du Om. Le fond reste distinct du dessin blanc et des points ; son intensité est limitée pour conserver le contraste du Om.

Le dessin, la main, le bol et la lampe ne sont plus agrandis depuis des petites images raster. La main et les coupelles passent par le SVG natif R246. Le kolam est reconstruit depuis les portes du générateur original, puis rasterisé avec couverture au niveau des pixels physiques. Les courbes restent en cache tant que le motif ne change pas.

HARMONY, PEACE et les chiffres appellent le véritable Text du firmware, pas Abel, Helvetica ni la police simplifiée du SDK. Les chaînes sont en minuscules, comme l’exige la table de glyphes stock ; l’écran les affiche en capitales. Aucune fonte propriétaire n’est incluse dans le KNL ou le paquet.

Les trois colonnes gardent des axes fixes, sans zoom selon la matrice. Les grands chiffres utilisent la taille native 44 pour éviter de toucher le bas. Les lignes HARMONY et PEACE sont ramenées à la taille native 11 pour retrouver leurs marges.

Le champ de fumée est limité à la bande de droite (42 × 80 cellules). Il monte à cadence réduite, avec transport latéral fractionnaire doux et cache de pixels. Il reste présent lors d’un changement de motif ou de page. La farine reste immobile.

Les sources audio et tables sont identiques à la RC9c : six cordes indépendantes et T2 natif conservés. Aucun preset n’est réécrit.

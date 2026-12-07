# Tanpura / Kolam — étude 07 : compositions aérées

Matrice plafonnée à 12 colonnes × 6 lignes, minimum 2 × 2 et centre 7 × 4. Le cadrage conserve des cellules carrées et des marges. Cette limite vise une meilleure lecture du dessin dans les coordonnées 320 × 160 ; aucune qualification matérielle n'est revendiquée.

Le macro Croisements choisit désormais aussi une composition : tressage continu, îlots latéraux, ou rubans séparés. Des corridors de cellules réellement vides créent les respirations ; ils ne coupent jamais un trait ouvert. Les points des cellules absentes disparaissent. La sélection reste en orbites symétriques, avec une répartition interne adaptée à chaque composition. Dans les ornements aérés, retirer un croisement le remplace par un virage de liaison plutôt que de séparer systématiquement chaque point en un cercle.

Le point de départ Aéré utilise une grille 9 × 5, avec 19 points actifs, une bande centrale et deux petits ornements en haut et en bas. C'est une interprétation des références fournies, pas une reproduction de leurs tracés.

Tension -100 : chemins M/L/Z uniquement, angles vifs et aucune courbe de Bézier au repos. De -100 à 0, les coins s'arrondissent progressivement vers la géométrie précédente. Au-dessus de 0, les courbes continuent d'évoluer. La vibration locale amortie est conservée ; une note peut donc momentanément onduler une ligne droite.

Quatre potards conservés, moteur sonore WebAssembly inchangé. Bouton Aéré ajouté aux points de départ de cet aperçu. Aucun .knl, aucune génération de firmware, aucun nouvel essai d'émulateur.

Tests : 45 configurations de symétrie et couverture des cellules actives ; 15 configurations à -100 avec absence de commandes courbes ; ancrages immobiles. Chrome : composition Aéré symétrique, grille maximale 12 × 6, treillis rectiligne, audio et excitation locale, aucune erreur JavaScript, aucun débordement à 360 px. Captures inspectées ; répartition et boucles ajustées après revue.

Sources : tools/kolam-worker.js, tools/inline.js, tools/inline-template.html. Reconstruction : python3 tools/build-inline.py. Kolam Maker MIT, Olivier Giulieri, conservé avec sa licence dans vendor/.

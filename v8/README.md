# Atelier Kolam — preview visuelle v8

Aucun audio, fichier KNL ou travail sur l’émulateur. Le dessin reste complet.

Six contrôles : Matrice (3 à 12), Format, Croisements, Évidement, Composition et Tension. Évidement retire des orbites symétriques de points ; Composition change leur ordre de retrait. Croisements agit uniquement sur les passages, indépendamment des points. Les miroirs sont conservés sur les deux axes ; les grilles carrées conservent aussi les symétries du carré. Une orbite centrale reste présente même à 100 % d’évidement.

Validation : couverture topologique de quatre passages par point, symétrie des passages, fermeture, puis vérification numérique des courbes dessinées : nombre d’enroulement non nul autour de chaque point dans au moins un circuit, et absence de contact avec le disque visible du point. Ce contrôle ne constitue pas une certification exhaustive de toutes les règles traditionnelles du kolam.

`node tools/check.cjs` : 864 combinaisons validées, plus cas négatifs (point extérieur, contact avec le trait). Preview navigateur : quatre compositions, modification d’évidement, tension à -100, largeur mobile ; aucune erreur JavaScript observée.

Le moteur MIT de Kolam Maker (Olivier Giulieri) est conservé dans vendor avec sa licence. Adaptation en mémoire du marqueur de visite pour éviter son débordement après 255 circuits. Aucun accès réseau dans la preview.

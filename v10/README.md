# Atelier Kolam v10 — évitements et référence

Preview purement visuelle. Évitements remplace Croisements : 0 conserve tous les croisements internes ; augmenter la valeur pose des miroirs par groupes symétriques. Les statistiques indiquent le nombre réellement évité parmi les passages internes disponibles. Les bordures extérieures ne sont pas comptées parmi les évitements.

Le preset initial « Référence · 29 points » reconstitue la structure de la photographie fournie : grille 7×7, rangées 1/5/5/7/5/5/1, 29 points, 44 passages internes possibles, 14 évitements, 30 croisements, 3 circuits fermés. Le tracé est régularisé sur une grille uniforme ; les irrégularités manuelles et la perspective de la photo ne sont pas reproduites.

Relevé des miroirs sur les coordonnées doublées du moteur : V aux X=4,6,8,10 et Y=5,9 ; H aux X=3,7,11 et Y=6,8. Tous les autres passages internes se croisent. Symétries horizontale et verticale ; ne pas imposer les quarts de tour à cette partition.

Composition Référence fixe le masque de points ; changer Évidement quitte ce masque pour une composition Losange modifiable. Agencement Référence priorise les 14 miroirs relevés. Variation 0 restaure ce relevé ; les autres valeurs explorent des placements déterministes. Tous ces presets utilisent le même moteur de tracé et de validation, sans dessin SVG statique de substitution.

Validation : 90 combinaisons incluant les extrêmes de grille, évitements, tension et les cinq familles sur le masque de référence ; couverture de 4 segments par point, fermeture, enroulement numérique, non-contact et symétrie. Assertions spécifiques : 0 évitement = 44 croisements ; preset = 14 évitements et 30 croisements ; retour déterministe au preset ; Variation change le trajet. Cinq presets inspectés en navigateur, interactions testées à 340 px sans erreur JavaScript ni débordement horizontal.

Contrôle géométrique numérique, sans certification exhaustive des règles traditionnelles du kolam. Moteur Kolam Maker MIT, Olivier Giulieri ; licence préservée dans vendor.

# Atelier Kolam v13 — détachement sans petits ronds isolés

Les points actifs sont visibles par défaut. La case Afficher les points reste disponible ; un nouveau numéro de version évite de reprendre par erreur la valeur masquée par défaut de v12.

La progression du détachement a été remplacée : on retire des orbites entières de points depuis l'extérieur, en fonction de leur distance au motif Ornements. Les propositions laissant un groupe de moins de trois points sont rejetées. Les étapes suivent des contours compacts (tressage, losange, croix, ornements séparés), sans la première phase de fermeture en ceinture de v12.

Un point seul étant nécessairement entouré d'un petit rond, les îlots d'un seul point sont retirés symétriquement ; si un masque extrême ne contient que de tels îlots, on conserve une petite trame centrale au lieu de vider l'écran.

Le trajet complet est également inspecté : un petit circuit de huit segments au plus, sans aucun passage croisé, est considéré comme un rond/capsule isolé. Ses miroirs internes sont réouverts en croisements, par groupe complet de symétrie, pour le rattacher aux entrelacs. On ne masque aucun morceau du trait et on ne supprime aucune boucle après coup. Les cases vides voulues dans le masque Ornements restent vides.

Validation : 84 combinaisons, à chaque pas de 5 % sur toute la course de Détachement, sur les presets Gouttes, Rotation, Tressage plein et le cas 12×5, Évitements 33, Évidement 47, Nœuds, Variation 4. Aucun petit circuit isolé détecté ; fermeture, symétrie, couverture quatre segments par point, enroulement et non-contact passent. Le preset Gouttes reste à 29 points et 30 croisements ; Ornements à 53 points et cinq îlots.

Preview navigateur : points visibles par défaut, course 0/20/40/60/80/100 inspectée, affichage des points réversible, largeur mobile sans débordement, aucune erreur JavaScript. Vérifications géométriques numériques, pas certification exhaustive des règles traditionnelles.

Aucun audio, KNL ou émulateur. Kolam Maker MIT, Olivier Giulieri ; licence préservée dans vendor.

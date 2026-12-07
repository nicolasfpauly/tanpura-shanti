# Tanpura / Kolam — étude visuelle 04

Correction de comportement demandée par Nicolas : le kolam est toujours complet. Aucun dessin progressif, aucune tête de tracé, aucun avancement par quarts et aucune mutation déclenchée par une note. Les quatre potards existants contrôlent simultanément le son conservé et la géométrie :

- Matrice / Pincement : grille carrée de 2 × 2 à 64 × 64, avec 7 × 7 au centre.
- Croisements / Jawari : part des passages internes qui se croisent.
- Boucles / Corps : réorganisation des miroirs H/V pour modifier le nombre de circuits fermés, avec une influence sur l'ouverture des boucles.
- Courbure / Résonance : coefficient des courbes de Bézier.

Les boucles et les croisements sont mathématiquement liés. Le compteur affiche les nombres réellement obtenus, jamais une cible présentée comme résultat. La recherche de topologie est bornée pour conserver une réponse rapide aux grandes grilles. Le calcul s'effectue dans un Worker et l'ancien motif reste entier jusqu'au remplacement atomique par le nouveau motif entier.

Au centre des quatre contrôles, le motif exact 7 × 7 de Kolam Maker est conservé : 1 boucle, 196 segments, 68 croisements. Chaque variante couvre 4*n*n arêtes en circuits fermés. Blanc sur noir, coordonnées 320 × 160, échelle uniforme et carré central. Une vibration transversale très légère (maximum .32 pixel) suit le niveau audio ; elle n'efface aucun tronçon et ne change pas l'épaisseur du trait dans le temps. Elle est désactivée avec prefers-reduced-motion.

Moteur Kolam Maker MIT d'Olivier Giulieri dans vendor/kolam.js, sans modification. L'adaptateur remplace dans la copie d'exécution l'affectation du numéro de boucle dans Uint8Array par un booléen de visite : la version amont déborde autrement à partir de 256 circuits, alors que la grille 64 × 64 peut en contenir 4096. Licence MIT conservée et incluse dans le fragment.

Le moteur sonore WebAssembly est identique aux V2 et V3. Aucun .knl, aucun émulateur ni firmware généré dans cette étape. Cette plage de densité est une exploration navigateur, sans qualification de performance sur l'OP-1 physique.

Validation Node : grilles 2..64, référence exacte, 4096 boucles, couverture complète et fermeture des chemins. Chrome isolé : activation audio et quatre contrôles, grille minimale et maximale, 4096 circuits, aucune erreur JS, pas de débordement à 360 px. Le nombre de pixels du dessin reste complet dès l'attaque et pendant la note (pas de révélation). Captures center.png, grid-2.png et grid-64.png inspectées.

Sources éditables : tools/inline.js, tools/inline-template.html, tools/kolam-worker.js. Reconstruction : python3 tools/build-inline.py. Le fragment rangoli-tanpura.html est autonome, sans réseau.

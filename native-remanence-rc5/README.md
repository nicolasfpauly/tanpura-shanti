# Tanpura / Kolam — Couleur et rémanence 0.4.0-rc5

KNL pour OP-1 original / Hundekraft 3.3.2. Mise à jour du moteur seulement, presets et firmware conservés.

## Dessin

Centre vert uni, sans dégradé spatial. Les quatre ornements du cadre détaché et les satellites sont blancs. Les éléments de la matrice entière restent verts lorsqu'il n'y a pas de cadre détaché. La couleur ne change pas les points ni les tressages.

Seuls les points actifs sont bleus. Leur largeur est doublée : 2 × 2 pixels logiques, centrés sur les coordonnées fixes ; la conversion à la dalle conserve l'échelle uniforme. Le trait vert et blanc gagne environ 0,25 unité de largeur par l'élargissement de son pinceau précalculé, sans épaississement recalculé pendant le jeu.

## Poudre

La rémanence est toujours rouge, même à l'attaque. Aucun grain blanc. Rouge −100 : aucune rémanence ; 0 : une trace modérée ; +100 : poudre plus dense et persistante. Le champ conserve la dérive tournante lente et la brise discrète de RC4, indépendamment du kolam sélectionné.

Champ 80 × 40, six grains par cellule en jeu léger, quatre à partir de trois voix, deux sous pression audio détectée par Hundekraft. La densité habituelle pendant les accords est doublée par rapport à RC4, l'injection est renforcée et la décroissance ralentie. Les positions sont dispersées plutôt qu'alignées en damier. Aucun retour aux grands remplissages de pixels de RC3.

L'historique et les particules restent présents lors d'un changement de kolam et au rechargement de la page. Aucun fondu entre dessins, aucune boucle de rattrapage en revenant du séquenceur.

## Son et commandes

Audio strictement identique à RC4, course sonore bleue inversée conservée. Six cordes indépendantes, même gain et enveloppe T2. Bleu : matrices 1/3/5/7/9, pas fixe 16 ; vert : tressages ; blanc : espaces/cadre/satellites ; rouge : rémanence. Cadrage uniforme inchangé.

`tanpura.knl` contient le moteur, `source/` ses sources et son générateur, `validation/` les tests locaux et la preuve de transfert lorsqu'elle est disponible. Aucun SDK, firmware, mémoire d'instrument ou preset supplémentaire. Les comparaisons avec RC3 nécessitent la copie de cette version dans le dossier voisin.

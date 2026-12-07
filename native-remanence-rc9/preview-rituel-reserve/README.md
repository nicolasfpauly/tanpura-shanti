# Rituel / Réserve — preview interactive

Preview dans la conversation, sans installation ni changement sur l’OP-1.

- Bleu : débit et densité de la poudre ; en Réserve, présence de la grille et dispersion bleue près du tracé.
- Vert : matrice 1 / 3 / 5 / 7 / 9, pas fixe de 16 unités, cellules carrées. Aucun zoom.
- Blanc : douze tressages pour chaque taille, mêmes points conservés.
- Rouge : présence du Om, durée et diffusion des échos rouges, déjà présents au repos puis renforcés par les notes.

La preview joue le même DSP RC9c compilé en WebAssembly, avec six cordes indépendantes et l’enveloppe de démonstration du banc navigateur. Les réglages audio sont fixes pendant cette exploration visuelle. Le T2 / le firmware ne sont pas émulés par ce clavier. Les gestes et la diffusion en JavaScript servent à comparer les deux concepts ; ils ne constituent pas une mesure de fluidité sur l’OP-1.

Les 60 combinaisons de taille et de choix de dessin sont exportés du catalogue géométrique du projet ; le banc de génération vérifie 1, 9, 25, 49 et 81 points respectivement pour chaque taille et pour les douze choix du blanc. Le module audio vient de `preview-om`, inchangé. Le masque Om vient de la référence fournie par le propriétaire.

Le bouton Accord tient quatre notes. Tenir les notes permet de les ajouter par clic ; un second clic les libère. Le clavier d’ordinateur A W S E D F T G Y H U J K est aussi jouable. Changer de mode conserve les notes et les échos rouges, tout en vidant les grains de l’ancienne scène.

Vérifié dans Chrome isolé : quatre puis six voix, switch en conservant l’accord, matrice inchangée quand on tourne le blanc, quatre contrôles actifs, absence de débordement à une fenêtre de 320 pixels et aucune exception JavaScript. Voir validation.json.

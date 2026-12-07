# Validation — 0.4.0-rc6

## Géométrie et commandes

Banc C sous AddressSanitizer et UndefinedBehaviorSanitizer : réussi. 177 formes conservées, couverture à 16 niveaux avec écart maximal 8/255, 20 955 combinaisons et 11 880 caches sur les panneaux 320/376/400. Centre blanc, cadre détaché et satellites verts, points actifs bleus ×2 : contrôlés par lecture des pixels. Les pas des commandes et les rôles vert/blanc sont échangés. Aucune modification de topologie, du pas fixe 16, du cadrage ou du trait épaissi de RC5.

## Fumée continue

Image de 12 800 intensités, advectée par un champ tournant et une brise lente. Aucun moteur de particules ou remplissage stipplé. Une cellule isolée de test est entièrement remplie, sans trous. Les pixels de fumée ne contiennent aucun bit vert/bleu, même pendant les notes.

L'historique est conservé bit pour bit au changement de motif et au rechargement de page. Une passe record ne peint pas ; le retour ne rattrape qu'une étape. Extinction complète vérifiée au repos. Limites du fond : 52 000 pixels en jeu léger, 36 000 à partir de trois voix et 26 000 si le core signale une charge élevée ; elles sont respectées pendant les tests de six notes et de changements répétés.

Les plages verticales de même couleur sont regroupées. Des écritures 32 bits alignées peignent deux pixels RGB565 voisins. Moyenne du stress comparatif : 42024 pixels et 27958 opérations d'écriture, contre 79289 écritures simples dans RC3. Ce sont des comptes locaux, pas des mesures de cycles Blackfin ou de FPS. Le rendu continu coûte plus que la RC5 granuleuse ; le budget de fond limite cette charge supplémentaire.

## Audio et chargeur

Source audio identique octet par octet à RC5, hash dans audio-source-validation.json. Sorties comparées à RC3 au bleu complémentaire, cinq positions et une/quatre/six voix : identiques bit pour bit. Accords et octaves : aucune saturation du bus dans les cas testés, attaques indépendantes et T2 final préservés. Les pas échangés peuvent modifier la finesse physique des commandes vert/blanc ; à valeur identique la synthèse reste inchangée.

KNL : 93964 octets ; BSS : 349396 octets. CRC et relocalisations du chargeur C officiel comparés à Python à deux adresses. Les trois imports restent pris en charge par le core installé. Les captures smoke-3s, smoke-8s et smoke-changed proviennent du C sur Mac. Aspect et fluidité sur la dalle physique restent à confirmer par le propriétaire.

## Installation sur l'instrument

Réception SysEx avec CRC confirmé, T1 appliqué puis moteur relu après redémarrage : `0.4.0-rc6`, `loaded`, 93 964 octets, CRC d'en-tête `b7259f6f`. Les douze presets sont toujours présents, l'inventaire est identique et le CRC du core `9545985d` est inchangé. Aucun preset ni firmware envoyé. L'aspect de la fumée et la fluidité perçue sur l'OP-1 restent à évaluer par le propriétaire.

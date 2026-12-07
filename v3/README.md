# TANPURA / KOLAM — prototype fixe 03

## Motif exact et préparation

Source : https://evoluteur.github.io/kolam-maker/#shape=square&n=7&k=bgaaaadcapaalaataahasdaaaagj

Moteur MIT de Kolam Maker, Olivier Giulieri (2026), conservé sans modification dans `vendor/kolam.js` avec sa licence. Empreinte SHA-256 : 54589812ad4adf49065563a751e734d611e336c84bb55bf9ef839783eb831ae1. `tools/prepare-kolam.cjs` appelle les vrais decode(), trace() et loopPath(), avec l'arrondi par défaut du site (55 %, coefficient Bézier .5625).

Vérifications : carré 7 × 7, un circuit fermé de 196 segments, 84 décisions internes dont 68 croisements et 16 virages. Vérification indépendante des 196 arêtes diagonales uniques, sans raccorder les passages aux croisements. La fermeture de trace() exige le retour à la position ET à la direction initiales.

Mise en page uniforme : u=10 sur les deux axes, translation (90,10), cadre 320 × 160. Bornes du tracé [92.9,12.9] à [227.1,147.1], donc carré 134.2 × 134.2 centré en (160,80). Blanc sur noir, sans ancienne géométrie générative ni déformation par les potards.

## Animation et audio

`build/kolam.json` et `tools/kolam-data.js` contiennent le trajet préparé et une table de longueur cumulative à 3 977 points. Les cubiques sont subdivisées adaptativement avec un critère polygone/corde < .00001 px. Longueur préparée 2591.26601 px ; getTotalLength() de Chrome 2591.28173828125 px (écart .01573 px, environ .00061 %).

Chaque vraie note-on est confirmée par l'AudioWorklet après déclenchement du moteur, avec son horodatage audio. Cette confirmation accorde exactement L/4 au tracé. L'affichage interpole le déplacement de la pointe entre les attaques, en estimant leur intervalle à partir de l'intervalle précédent (premier quart : .9 s). Si les attaques cessent et que la longueur accordée est épuisée, le trait attend. Il n'invente pas de pincements. Quatre confirmations donnent exactement un tour ; la cinquième commence le suivant. Le motif complet est montré avant le premier pincement.

Le moteur sonore est **strictement identique à la V2** : SHA-256 du WebAssembly 2d4cc3b4fc150753fda06e7460c39c4c5360c1bb6b7f8beabcbeb560e1129bc0. Quatre potards -100..100 conservés. Les changements de paramètres ne sont pas des pincements et n'avancent pas le trait. Pas de mutation en direct dans ce prototype.

## Vérifications de l'aperçu

Tests Node : topologie, couverture, fermeture, longueur accordée, interpolation monotone et cinq tours successifs. Tests Chrome isolé : activation audio, quatre notes réelles donnent exactement L, monochromie pixel par pixel, pas d'erreur JavaScript, pas de débordement à 360 px. Captures dans `build/`.

Reconstruction : `node tools/prepare-kolam.cjs`, puis remplacement de la constante KOLAM dans la source graphique et `python3 tools/build-inline.py`. Le fragment final est autonome et ne fait aucune requête réseau.

## Vérification native

**Rendu fixe validé** : `build/native-kolam-full.png`, capture de l’écran s5 (dsynth), inspectée visuellement. Le framebuffer de l’émulateur est en 400 × 200, soit un agrandissement uniforme 1.25× des coordonnées natives 320 × 160. Le fichier de commandes sélectionne explicitement s5 ; l’écran digital de s1 ne montre pas ce SVG.

Le test graphique utilise l'émulateur local OP-1 R246 et une copie privée de sa NAND en mode snapshot. Il remplace le SVG de l'écran dsynth dans cette copie, en conservant les nœuds attendus par son callback. L'ancien décor est couvert par un aplat noir et le kolam est ajouté ensuite. Les 196 commandes de tracé sont réparties en chemins courts ; SVG propre au kolam : 4 514 octets, sous 8 KiB, uniquement commandes natives M/L/C/Z, précision limitée.

L'ECC Blackfin des données NAND doit être recalculé : huit blocs de 256 octets, paire de parités de 11 bits stockée dans OOB[32:64]. L'algorithme est vérifié contre les pages originales avant modification. Les premiers essais avaient conservé cet ancien ECC, entraînant des corrections de données indésirables et des erreurs de parsing ; leurs erreurs ne caractérisaient pas le SVG.

Ce banc valide le dessin SVG fixe dans le moteur graphique original, **pas l'animation native, le moteur audio natif ou l'intégration Hundekraft 3.4 beta**. Aucun .knl n'est généré. Aucun OP-1 physique ni fichier d'origine de l'émulateur n'est modifié. NAND/OTP restent privés dans /private/tmp/kolam-native-proof ; ils ne sont pas intégrés à l'aperçu.

## Mutations différées

Aucune mutation dans cette version. Pour une étape suivante : au terme d'un cycle, proposer une modification locale dans un seul quadrant, puis retracer et accepter seulement si un unique circuit orienté couvre les 196 arêtes. Conserver la version fixe si ce contrat échoue. Préparer la nouvelle géométrie hors audio avant de l'échanger à la frontière d'un cycle.

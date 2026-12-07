# Validation — Shanti 0.6.0-rc1

## Moteur natif

- Compilation Blackfin BF524, entiers fixes uniquement ; aucun calcul flottant,
  allocation ou accès fichier dans le callback audio.
- Six états de corde, d'excitation vocale, de filtres et de phase indépendants.
  La voix do initiale reste identique échantillon pour échantillon lorsque cinq
  autres notes commencent. Aucun gain dépendant du nombre de touches.
- ASan / UBSan : seize combinaisons extrêmes des quatre potards, accords à six
  voix, six unissons, balayages continus et relâchements indépendants.
- Chaque voix conserve son articulation : les positions observées diffèrent
  entre notes entrées à des instants différents. A/AU/MM ont des spectres
  distincts à réglages identiques des autres contrôles.
- Dans les extraits natifs, les composantes propres au do et au sol restent
  présentes pendant l'entrée des notes suivantes. Les huit WAV ont été rendus
  depuis le C natif final, sans ambiance externe ni normalisation de maquette.
- Le pic des six unissons est de 30 395, sans saturation numérique ; le biais
  moyen mesuré est de -0,447 unité PCM16. La sortie reste bornée par voix.
- Notes MIDI 0/12/24…108/111/114/120/127 et aigus au rouge intermédiaire : pas de
  défaut numérique. Au-delà de la bande vocale, un fondamental au taux natif
  remplace les formants à demi-cadence pour éviter le repliement. La plage de
  fréquence interne reste bornée à environ 24 Hz–8 kHz, comme la base précédente.
- L'enveloppe de volume demeure celle de T2 : le KNL n'enregistre ni enveloppe
  propriétaire ni gestionnaire note_off. Le test hôte applique des enveloppes
  par voix pour vérifier le contrat ; il ne simule pas les courbes stock R246.

## Charge et chargeur

Le rapport Blackfin mesure douze configurations à une et six voix, y compris les
attaques, réattaques, graves et aigus. Ce sont des limites basses du simulateur
ISA : le DSP stock, les interruptions et les stalls mémoire ne sont pas inclus.
La comparaison à la RC2 est jointe ; elle ne constitue pas une mesure de FPS ou
une garantie de cadence sur l'instrument physique.

Le chargeur C officiel et la relocalisation Python produisent les mêmes images
à deux adresses. Le fichier charge moins de 1 Mio et conserve les deux imports
attendus, knobs et screen_hash. Les huit presets AIFC ont été relus et leurs
métadonnées vérifiées. Aucun sample ou firmware n'est fourni.

## Écran et émulateur complet

Les fichiers du moteur géométrique, du SVG, de la fonte native, des couleurs et
des cinquante-neuf kolams sont identiques à la RC2 précédente ; seule la
présentation du nouveau moteur audio est modifiée dans le commentaire source.
Le test visuel ASan/UBSan conserve les parcours fermés, cellules fixes, compteur
0–99 et caches bornés, ainsi que la fumée lors des changements de page et de
motif. Le LFO vocal ne reconstruit pas les dessins.

Le KNL final, SHA-256
0a8dbbd6a1cc568cd7ced12bd703c5531ab8836d9070bf52a73cd4d0c7afa908,
a démarré dans l'émulateur complet Hundekraft 3.3.2 / R246. Six touches ont été
pressées successivement, puis passage au séquenceur, retour au synthé et
relâchement des six touches. Les captures confirment les textes et chiffres
natifs, le compteur 84, le kolam procédural et la lampe/Om. Le journal se termine
proprement, sans avertissement de décimation dans cet essai. Le JIT hôte est
restreint avec --tier-threshold 2147483647 --no-tier-background pour éviter une
limitation de son compilateur hôte.

## État de livraison

KNL de 98 808 octets, version 0.6.0-rc1, huit nouveaux presets. Les empreintes et
les rapports exacts des sources sont joints. Le KNL et les huit presets ont été reçus par l'OP-1, avec CRC de transport
vérifiés pour les neuf fichiers. Après T1 et redémarrage, l'inventaire confirme
0.6.0-rc1 chargé, 98 808 octets et CRC de plugin cdfad8c1. Les huit nouveaux
presets sont présents et les douze précédents conservés. Le CRC du firmware
reste 9545985d. La fluidité réelle, le niveau et le timbre restent à apprécier
à l'écoute sur l'instrument.

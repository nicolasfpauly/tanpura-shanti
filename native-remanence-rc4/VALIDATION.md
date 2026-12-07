# Validation — 0.4.0-rc4

## Rémanence et géométrie

Banc C réel sous AddressSanitizer et UndefinedBehaviorSanitizer : réussi. 177 composants, 20 955 combinaisons de commandes et 11 880 caches pour les panneaux 320/376/400. Même géométrie, mêmes points et même cache de premier plan que RC3. Couverture sur 16 niveaux, écart maximal 8/255 avec la référence géométrique.

Champ de rémanence : 3 200 cellules au lieu de 12 800 ; double tampon échangé par pointeurs sans recopie. Écriture de quatre grains fixes par cellule, ou deux pendant les accords/charge audio. Pool de 48 particules au lieu de 96. L'historique ne dépend pas de la géométrie sélectionnée et n'est pas réinitialisé lors d'un rechargement de page. Les passes record n'avancent pas la simulation. Le retour effectue au plus une étape, sans boucle de rattrapage.

Stress local six voix, rouge maximum, changements de kolam toutes les quinze images : moyenne de 10985 écritures de pixels contre 79289 pour RC3, soit 86.1 % de moins ; maximum 11913 contre 84780. Ce sont des comptes d'écritures du renderer natif exécuté sur Mac, pas une mesure du débit de la dalle physique. Détails dans powder-cost-validation.json.

La dérive du champ est principalement tournante, avec irrégularité spatiale douce et brise lente ; le test mesure la composante tournante supérieure à la fuite radiale. Poudre fraîche : composantes vert/bleu non nulles pendant les notes, puis disparition de ces composantes ; ancien historique toujours rouge. Aucun passage de calcul supplémentaire sur les 3 200 cellules pour la couleur blanche.

## Audio

Cinq positions de bleu, une/quatre/six voix : sortie identique bit pour bit à RC3 avec le bleu complémentaire, toutes les autres commandes identiques. Notes simples, accords successifs quatre/six voix et octaves : aucune saturation du bus dans les cas testés, chaque corde conserve sa propre attaque et son état. T2 reste l'enveloppe finale (flag sum_block 0x40). Aucun changement de gain supplémentaire.

## Chargeur

KNL : 96,404 octets ; BSS : 314,992 octets. CRC et relocalisations du chargeur C officiel comparés à Python à deux adresses. Trois imports : réglage des pas de potards, hash écran et op1_gfx_heavy ; tous présents dans le SDK 3.3.2 local. Le signal de charge ne touche que le détail visuel, pas le moteur audio.

Les captures sont issues du C compilé sur Mac, pas du firmware émulé ni de l'instrument. Fluidité perçue en alternant T1/séquenceur et accords prolongés : à confirmer sur l'OP-1. Le journal SysEx distingue réception CRC, validation T1 et moteur chargé après redémarrage.

## Installation physique

KNL reçu par SysEx avec CRC confirmé ; T1 appliqué par le propriétaire. Relecture après redémarrage : `0.4.0-rc4`, `loaded`, 96 404 octets, CRC d'en-tête `58aa07ca`. Les douze presets et le CRC du core `9545985d` sont inchangés. Réactivité en alternant la page synthé et le séquenceur et rendu du vent/blanc : à évaluer par le propriétaire, aucune mesure de FPS matériels revendiquée.

# Validation — 0.4.0-rc3

## Visuel

Banc C compilé avec AddressSanitizer et UndefinedBehaviorSanitizer : réussi. Les 177 composants correspondent au rendu géométrique de référence ; la couverture anticrénelée est quantifiée sur 16 niveaux, écart maximal 8/255, sans modification de topologie. 20 955 combinaisons de commandes construites ; 11 880 caches dalle/commandes vérifiés sur 320, 376 et 400 colonnes. Cache maximal : 11 237 écritures sur 16 384 disponibles. Aucun calcul de courbe à l'exécution.

Aux trois valeurs du rouge, le cache du trait blanc et des points bleus reste identique pendant les notes. Le nombre de pixels bleus correspond exactement aux points actifs. Rouge minimum : aucun historique ni grain. Au centre : faible lumière rouge ; au maximum : intensité et densité supérieures. Le changement de géométrie conserve bit pour bit l'historique et les particules existantes. Extinction naturelle vérifiée au repos. Les passes record ne peignent pas.

## Audio

Notes simples et six voix aux extrêmes et au centre, accords progressifs de quatre et six voix, avec notes distinctes et octaves : réussi, aucune saturation du bus dans ces cas. Chaque attaque ne réinitialise que sa voix ; les autres continuent de sonner et gardent des identifiants distincts. Gain nominal avant adaptation polyphonique : +6 dB. Six voix de synthèse conservées et T2 reste l'enveloppe finale (flag 0x40).

Les presets existants sont configurés en POLY. Le SDK peut supprimer une voix quand le budget audio est dépassé ; c'est une hypothèse expliquant le ressenti matériel précédent, pas une surcharge mesurée. Le nombre de partiels calculés est réduit en grands accords pour alléger le moteur.

## Chargeur et limites

KNL : 92 460 octets ; BSS : 312 832 octets. CRC et relocalisations vérifiés par le chargeur C officiel et son équivalent Python, à deux adresses. Les mesures et captures sont issues du C compilé sur le Mac, pas d'un firmware émulé. Ni FPS sur instrument, ni qualité audio perçue, ni centrage physique ne sont encore confirmés pour cette version.

Le cadrage uniforme de RC2 est conservé. Aucun zoom dépendant du nombre de points. Le journal SysEx distinguera réception vérifiée, application T1 et relecture après redémarrage.

## Installation sur l'instrument

Réception SysEx et CRC confirmés, mise à jour appliquée puis moteur relu après redémarrage : `0.4.0-rc3`, `loaded`, 92 460 octets, CRC d'en-tête `ef4f429f`. Inventaire des douze presets identique ; CRC du core `9545985d` inchangé. La fluidité perçue, la tenue des accords et le niveau audio restent à écouter/regarder sur l'instrument.

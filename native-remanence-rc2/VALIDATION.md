# Validation — 0.4.0-rc2

Banc C réel sous ASan/UBSan : 177 composants natifs, 20 955 combinaisons de commandes ; matrices et topologie inchangées, pas carré de 16. Le rendu de la nouvelle géométrie n’attend aucune phase de fondu. Une passe record ne reconstruit pas les courbes.

Panneaux 320/376/400 : coordonnées bornées, 171 points fixes visibles, échelle uniforme et correction de cadrage. Le banc hôte ne prouve pas le centrage perçu sur la dalle physique.

Régression ciblée : une attaque courte dont l’enveloppe n’est pas capturée par le GUI produit un historique nul dans RC1, non nul dans RC2. Les événements de notes et le potard rouge participent au hash qui réveille la page. Les grains sont effectivement hors du trait. Rouge −100 : historique et grains nuls ; 0 : blanc ; +100 : rouge et densité supérieure. Extinction finie au repos. Les passes record évitent la peinture.

DSP/coefficient et trois WAV de référence identiques à RC1, une et six voix testées. T2 reste l’enveloppe finale (flag sum_block 0x40, aucune enveloppe privée). CRC, sections et relocalisations du chargeur C officiel comparés à Python à deux adresses.

Captures et mesures de temps issues du C compilé sur le Mac ; ni captures de firmware émulé, ni FPS matériels revendiqués. Le journal de transfert distinguera la réception, T1 et la relecture après redémarrage. Performance et cadrage physiques restent à confirmer par l’utilisateur.

## Transfert matériel

Réception SysEx et CRC confirmés, T1 appliqué, puis moteur relu après redémarrage : `0.4.0-rc2`, `loaded`, 51 644 octets, CRC d’en-tête `3ad174c8`. Les 12 presets sont inchangés dans l’inventaire ; le core reste `9545985d`. La fluidité et le cadrage visuels restent à confirmer par le propriétaire.

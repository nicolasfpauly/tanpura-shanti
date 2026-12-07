# Validation — 0.4.0-rc1

- Atlas v42/v45 : 177 composants, 24 tressages, cinq matrices impaires. 120 comparaisons géométriques numériques du générateur.
- Banc C réel sous ASan/UBSan : 20 955 combinaisons physiques de commandes, boucles fermées, quatre segments par point actif, bornes mémoire et grille carrée de 16.
- Rendu des panneaux 320/376/400 : aucun débordement, 171 points fixes, image historique conservée lors d’un changement de motif, extinction finie au repos ; les passes de hash/record évitent la peinture.
- Transitions de 240 ms pilotées par le temps GUI SDK, même sans horloge audio. Cadences plafonnées ; les mesures en microsecondes sur le Mac ne sont pas des FPS matériels.
- DSP : quatre fichiers source/coefficient et trois WAV de référence identiques à la 0.3.0-rc1 actuellement installée. Une et six voix testées ; flag sum_block 0x40, pas d’enveloppe privée ni de callback note_off ; T2 conserve l’ADSR final.
- Chargeur C officiel : CRC, sections et relocalisations identiques à Python à deux adresses. Taille et SHA-256 dans loader-report.json.

Les images de contrôle proviennent du C natif compilé sur le Mac, pas d’un émulateur du firmware ni de la dalle physique. La performance matérielle reste à juger sur l’instrument après installation. Le journal SysEx distingue réception CRC, T1 et relecture après redémarrage. Aucun firmware ni preset transféré.

## Transfert matériel effectué

KNL 0.4.0-rc1 reçu et CRC vérifié par SysEx, appliqué par T1, puis relu après redémarrage : `loaded`, 50 772 octets, CRC d’en-tête `a84fe9c3`. Les 12 presets Tanpura sont identiques dans l’inventaire et le CRC du core reste `9545985d`. Cette relecture confirme le chargement ; l’appréciation visuelle et les FPS sur la dalle restent à confirmer par l’utilisateur.

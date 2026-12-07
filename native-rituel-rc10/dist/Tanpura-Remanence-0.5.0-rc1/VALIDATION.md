# Validation — 0.5.0-rc1

- Sources audio tanpura.c et dsp_tables.h conservées de RC9c, comparaison binaire dans le rapport.
- AddressSanitizer + UndefinedBehaviorSanitizer : 59 formes × 46 quantités × 3 résolutions, cache maximal 21 949 pixels ; échelles uniformes centrées, sans sortie de tableau.
- Six notes avec changements fréquents, skip des enregistrements d’écran et reprise : validés.
- Accords de quatre et six cordes, y compris octaves : chaque note déclenche uniquement sa voix ; les autres continuent à résonner ; aucun écrêtage du bus dans le test.
- Chargeur C officiel du SDK et relocalisation Python identiques à deux adresses ; CRC et deux imports attendus vérifiés.
- Simulateur d’instructions Blackfin (hors stalls SDRAM/cache et DSP stock) : rendu rouge maximum en cache ~1.64 M cycles ; changement de motif ~3.37 M cycles. À comparer aux ~3.02 M / 6.50 M de la RC9c dans le même banc. Ce sont des estimations basses, pas une mesure de cadence matérielle.
- Capture du rendu C inspectée à 320 × 156 et capture Figma finale inspectée. Les lettres, la lampe et la géométrie sont lisibles ; une capture n’est pas une vérification physique de l’OLED.

Les rapports du transfert et de l’émulateur seront ajoutés séparément. Le chargement SysEx vérifié est distinct de l’écoute et de l’appréciation visuelle sur l’instrument.

## Installation physique vérifiée

Le 6 décembre 2026, KNL 0.5.0-rc1 (87 664 octets, SHA-256 f48ecc71a0e1b73f0980912707a0e23c8cf882eed51833df6fb55e8a5093f467) reçu par SysEx, CRC de transport vérifié, mise à jour appliquée et OP‑1 redémarré. L’inventaire renvoie `loaded`, avec le CRC d’en-tête attendu 711e2d12. Les douze presets sont identiques avant/après et le core reste 9545985d. L’écoute et l’appréciation visuelle de l’instrument restent à l’utilisateur.

L’émulateur complet a également démarré sur le nouveau rendu, accepté six notes et retrouvé la page synthé après le séquenceur. Aucun avertissement de décimation n’a été observé dans ce test. Le JIT LLVM hôte a nécessité un seuil de recompilation élevé après un débordement de sa propre pile ; voir emulator-validation.json. Ce contournement concerne uniquement le banc local.

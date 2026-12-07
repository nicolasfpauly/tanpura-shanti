# Validation — 0.5.0-rc2

- ASan et UBSan : 59 topologies × trois grilles natives ; parcours fermés avec quatre segments par point, compteurs de 0 à 99 et caches bornés. Les tailles restent 1/3/5/7/9 et le pas des cellules est fixe.
- Le champ de fumée reste dans sa bande, atteint le haut de l’écran en jeu polyphonique et ne se réinitialise pas lors d’un changement de motif ou d’une page enregistrée.
- Le chargeur officiel C et la relocalisation Python produisent les mêmes images à deux adresses. Deux imports attendus : knobs et screen_hash.
- Les lettres et chiffres sont des objets Text natifs R246. Le test C ne simule pas les fontes ou le rasteriseur SVG propriétaires : seul l’émulateur complet confirme leur rendu.
- Le simulateur d’instructions mesure les calculs géométriques et la fumée, sans les stalls mémoire, le DSP stock ni les appels SVG/Text de R246. Ses résultats sont des limites basses, pas une mesure de cadence sur l’OP‑1.

Voir les rapports pour le rendu de l’émulateur et l’état du transfert. L’écoute et l’appréciation de l’écran physique restent distinctes d’un chargement SysEx vérifié.

## Rendu final contrôlé

La capture de l’émulateur complet confirme les objets Text stock, le compteur 99, la main SVG native et le kolam procédural. Les axes sont 54 (colonne gauche), 160 (matrice), 275 (colonne droite), en unités écran ; le compteur termine nominalement à y=148. Les marges de la colonne gauche et de la lampe ont été comparées visuellement. Le rouge maximum a été contrôlé au repos, avec six notes et après un aller-retour par le séquenceur. La fumée est limitée en intensité pour conserver le contraste du Om. Le journal se termine proprement, sans avertissement de décimation dans cet essai.

La version finale fait 53 848 octets, SHA-256 0bf2f66ae9ed2d944446c10fdb46865f52af5f8c074935c8943eaacbbd6e6f4b. Le KNL a été reçu par l’OP‑1 et son CRC de transport vérifié. L’état d’application et le chargement sont conservés dans sysex-transfer.json.

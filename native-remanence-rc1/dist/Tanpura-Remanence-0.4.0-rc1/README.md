# Tanpura / Rémanence — 0.4.0-rc1

OP-1 original, Hundekraft SDK 3.3.2. Moteur `tanpura`, presets existants conservés.

Le bleu choisit la matrice 1 / 3 / 5 / 7 / 9, le vert les 24 tressages du catalogue validé v42/v45, le blanc les espaces, le cadre et les satellites ; le rouge contrôle la luminosité et le passage au rouge. Pas fixe 16, cellules carrées, points blancs fixes sur tout l’écran. Les satellites et le cœur gardent leurs marges.

La rémanence douce de la preview v45 est adaptée en calcul entier : deux images de luminance 240 × 120, une empreinte préparée aux changements de motif, mise à jour de l’historique limitée à 10 Hz, premier plan à 20 Hz. L’historique est dilaté et légèrement tourné, puis s’éteint intégralement. Seuls les traits du kolam alimentent l’historique ; les 171 points ne bougent pas. Le fond bleu/violet est une adaptation de la palette de la preview, sans mélangeur RGB flottant.

Les quatre sources audio/coefficient et les trois enregistrements de référence sont identiques à la 0.3.0-rc1 installée. Six voix, ADSR T2 et identité des presets conservés. Aucun preset ni firmware n’est envoyé par le transfert de cette version.

Voir VALIDATION.md. Le banc natif hôte et le chargeur officiel sont vérifiés ; l’émulation complète Hundekraft et les FPS réels sur l’OP-1 ne sont pas validés. Le retour matériel reste à recueillir.

GPL-3.0-or-later avec permission OP-1 ; Kolam Maker par Olivier Giulieri sous MIT. SDK, firmware et données de l’appareil exclus.

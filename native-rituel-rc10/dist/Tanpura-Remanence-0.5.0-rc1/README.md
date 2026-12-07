# Tanpura / Rituel + Réserve — 0.5.0-rc1

Original OP‑1 / Hundekraft 3.3.2. Version 0.5.0-rc1 installée par SysEx ; chargement vérifié après redémarrage. Le design suit la frame Figma 16:9460 retouchée par Nicolas : HARMONY à gauche et PEACE au-dessus du Om, avec la nouvelle petite lampe à ghee.

- Bleu : quantité de farine fixe en pyramide, 0 à 45 grains, valeur affichée sous HARMONY. Audio de la RC9c conservé.
- Vert : matrice centrale 1 / 3 / 5 / 7 / 9, points actifs verts ; grille de réserve limitée à 9 × 9 et pas fixe de 16 px.
- Blanc : 24 positions de kolam, dont 22 tracés distincts en 9 × 9, avec évidements et centres/cadres ajourés.
- Rouge : Om et flamme rouges, respiration lente et petits échos de notes. Aucun grand champ de fumée.

Le dessin reste blanc avec le trait 2.05 px de la preview approuvée. Main, bol de farine, HARMONY, PEACE et coupelle à ghee proviennent du SVG Figma exporté. Le compteur emploie des chiffres fins précalculés. La farine ne tombe pas et ne s’anime pas. Les changements de dessin sont immédiats.

Le rendu utilise 59 formes précalculées et 61 tuiles de couverture, puis un cache de pixels natifs. Les cellules restent carrées ; la mise à l’échelle uniforme est centrée et ne dépend pas du nombre de points. Le code audio, les tables et les six cordes indépendantes sont identiques à la RC9c. Le T2 natif reste actif.

Voir VALIDATION.md pour les vérifications et leurs limites. Le transfert contient uniquement plugins/tanpura.knl ; il ne réécrit ni le firmware, ni les douze presets existants.

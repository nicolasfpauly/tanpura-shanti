# Tanpura / Kolam — Fumée 0.4.0-rc7

OP-1 original / Hundekraft 3.3.2. Moteur seulement ; firmware et presets conservés.

Le mapping visuel de RC5 est rétabli : BLEU pour les matrices 1/3/5/7/9 au pas fixe 16, VERT pour le dessin central vert uni, BLANC pour les espaces et le cadre/satellites blancs, ROUGE pour la fumée toujours rouge. Points bleus ×2 et trait épaissi conservés. Les pas vert/blanc reviennent à 127 / 33. Le son et l'enveloppe T2 restent ceux de RC6.

La fumée continue est plus présente : injection augmentée de 50 %, source élargie doucement, faibles opacités plus visibles, décroissance ralentie (jusqu'à environ 1,7 fois l'ancien intervalle au rouge maximum). La dérive nominale est environ 1,5 fois plus rapide. Elle suit le temps écoulé, y compris si le core réduit la cadence graphique.

Aucun grain ni particule. Le voile reste indépendant du dessin : changer de kolam ou revenir sur la page ne le réinitialise pas. Les bords du champ laissent la fumée s'évacuer. Un cas d'extinction globale lors d'une très forte densité est corrigé : les zones les plus denses restent visibles, au lieu d'être supprimées avec les faibles opacités.

Le rendu conserve les plages verticales et les écritures de deux pixels. Cibles du fond : 58 000 pixels en jeu léger, 42 000 en accord, 28 000 sous pression audio. Les grandes plages opaques peuvent dépasser cette cible douce plutôt que disparaître ; elles restent regroupées pour être peintes efficacement. La fumée renforcée coûte plus de calcul que la RC6 ; la fluidité réelle reste à évaluer sur l'OP-1.

`tanpura.knl` : moteur. `source/` : sources. `validation/` : tests, captures locales et journal SysEx. Aucun firmware, SDK, mémoire d'instrument ni nouveau preset.

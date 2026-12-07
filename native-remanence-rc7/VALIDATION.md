# Validation — 0.4.0-rc7

## Mapping et géométrie

Banc C sous AddressSanitizer et UndefinedBehaviorSanitizer réussi. 177 formes précalculées identiques à RC5/6 (couverture quantifiée : écart maximal 8/255), 20 955 combinaisons et 11 880 caches sur les panneaux 320/376/400. Le vert sélectionne le centre, le blanc les espaces/cadre/satellites ; pas 127/33 rétablis. Centre vert, éléments détachés blancs, points bleus ×2 vérifiés par lecture des pixels. Aucun changement de topologie, du pas fixe 16, du cadrage ou de l'épaisseur.

## Fumée renforcée

Champ continu 160 × 80, sans grains. Injection +50 %, élargissement de la source et courbe d'opacité plus sensible aux faibles valeurs. Intervalle de décroissance maximal environ 680 ms au lieu de 400. Transport nominal ×1,5, normalisé au temps écoulé avec des poids bornés dont la somme reste inférieure à 256. Les voisins hors champ lisent une sentinelle nulle, pour permettre l'évacuation au bord.

Historique conservé bit pour bit aux changements de motif et de page, passes record sans peinture, une seule étape au retour. Extinction naturelle complète vérifiée sur trois panneaux et trois valeurs du rouge. Une cellule isolée est remplie intégralement, sans trous. Un champ totalement opaque de régression reste visible même si son aire dépasse la cible douce ; il ne passe plus brutalement au noir. Les pixels de fumée ne contiennent aucun bit vert/bleu.

Stress de six notes avec changements de motifs : réussi. Cibles de pixels 58 000 / 42 000 / 28 000 selon la charge ; seule une très grande plage opaque peut dépasser la cible, dans la limite physique de la dalle. Plages regroupées et écritures 32 bits alignées conservées. Moyenne locale RC7 : 48544 pixels et 30579 opérations d'écriture, contre 27958 opérations pour RC6 et 79289 pour RC3. Les temps sur Mac ne sont pas des FPS sur OP-1 ; le renforcement augmente la charge face à RC6.

## Son et chargeur

Source audio identique octet par octet à RC6, hash archivé. Sorties identiques bit pour bit à RC3 au bleu complémentaire sur cinq positions et une/quatre/six voix. Accords et octaves sans saturation dans les tests ; attaques indépendantes et enveloppe T2 conservées. Les pas physiques vert/blanc reviennent à leur état de RC5.

KNL : 94208 octets ; BSS : 349656 octets. CRC et relocalisations du chargeur C officiel comparés à Python à deux adresses. Les captures viennent du C exécuté sur Mac. Aspect de la fumée et fluidité en jeu réel restent à confirmer par le propriétaire.

## Installation sur l'OP-1

KNL reçu par SysEx avec CRC confirmé, T1 appliqué puis moteur relu après redémarrage : `0.4.0-rc7`, `loaded`, 94 208 octets, CRC d'en-tête `820e3285`. Inventaire des douze presets identique et CRC du core `9545985d` inchangé. Aucun preset ni firmware envoyé. Le rendu réel de la fumée et la fluidité restent à évaluer par le propriétaire.

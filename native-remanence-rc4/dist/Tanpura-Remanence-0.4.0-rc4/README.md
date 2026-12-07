# Tanpura / Kolam — Rémanence 0.4.0-rc4

KNL pour OP-1 original / Hundekraft 3.3.2. Mise à jour du moteur uniquement : les presets existants et le firmware sont conservés.

## Rémanence légère

Le kolam demeure blanc à pleine intensité et seuls les points actifs sont bleus. La rémanence est calculée sur un champ 80 × 40 ; elle est affichée en grains espacés plutôt qu'en gros blocs pleins. Les accords de trois voix ou plus, ou le signal de charge du moteur Hundekraft, réduisent les grains secondaires sans supprimer l'historique.

La poudre fraîche est blanche pendant la note, puis laisse une trace rouge. Une dérive lente, légèrement tournante et irrégulière remplace les lignes qui fuyaient droit dans les coins. Les trajectoires sont indépendantes des changements de kolam.

Rouge −100 : aucune poudre ; 0 : légère trace ; +100 : trace rouge abondante et prolongée. Le trait du kolam reste blanc. Aucun fondu entre dessins. L'historique et les grains existants survivent aux changements de kolam et au rechargement de la page. Une reprise ne rejoue pas les calculs accumulés hors écran.

Bleu : matrices 1/3/5/7/9, pas fixe 16, cellules carrées ; vert : tressage ; blanc : espaces, cadre et satellites. Ces commandes visuelles et le cadrage de RC3 sont inchangés.

## Audio

Seule la course sonore du BLEU est inversée : −100 atteint désormais le son précédemment obtenu à +100, et réciproquement. Le moteur est identique à RC3 aux valeurs complémentaires du bleu, vérifié bit pour bit sur le banc local. Gain, autres commandes et enveloppe native T2 sont conservés ; six cordes indépendantes restent disponibles.

## Fichiers

`tanpura.knl` : moteur. `source/` : sources et générateur du rendu précalculé. `validation/` : tests, captures locales et journal de transfert lorsqu'il est disponible. Les scripts de comparaison avec RC3 nécessitent la copie locale de cette version, conservée dans le dossier voisin.

Aucun firmware, SDK, mémoire d'instrument ou nouveau preset n'est inclus. Les temps de calcul sur Mac ne représentent pas des FPS matériels. Voir VALIDATION.md.

# Tanpura / Kolam — Fumée 0.4.0-rc6

OP-1 original / Hundekraft 3.3.2. Mise à jour du moteur uniquement, presets et firmware conservés.

Bleu : matrices 1/3/5/7/9, pas fixe 16. Blanc : dessin et tressage central, maintenant BLANC uni. Vert : espaces, cadre et satellites, maintenant VERTS unis. Rouge : quantité et persistance de la fumée, toujours ROUGE. Les points actifs restent bleus ×2, le trait légèrement épaissi et le cadrage inchangé. Les pas vert/blanc suivent leurs nouvelles fonctions visuelles (33 / 127).

La rémanence est un champ d'image continu 160 × 80 qui se diffuse et se déforme lentement en volutes. Aucun grain affiché, aucune particule ni pointillé. Les anciens voiles restent présents quand le kolam change. Le dessin demeure net au premier plan ; aucun fondu entre dessins.

Rouge −100 : aucune fumée ; 0 : voile modéré ; +100 : fumée abondante et persistante. Elle finit par se dissiper au repos. Le nombre de pixels du fond est borné pendant les accords ; les opacités les plus faibles peuvent être retirées progressivement de l'affichage sans effacer le champ. Les plages de même couleur sont regroupées et les écritures alignées de deux pixels réduisent la bande passante.

Audio identique à RC5, y compris gain, course sonore du bleu et enveloppe T2. L'échange vert/blanc porte sur le visuel ; les correspondances sonores restent inchangées. Six cordes indépendantes conservées.

`tanpura.knl` : moteur ; `source/` : sources ; `validation/` : tests, captures locales et journal de transfert. Aucun firmware, SDK, mémoire d'instrument ou nouveau preset. Les captures locales ne prouvent pas les FPS sur la dalle.

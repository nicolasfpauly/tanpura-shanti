# Tanpura / Rémanence — 0.4.0-rc2

OP-1 original / Hundekraft 3.3.2, moteur `tanpura`. Les paramètres audio, les six voix et l’ADSR T2 sont conservés.

Changement de kolam immédiat : aucune image ancienne, aucun fondu ni tri de grains. Les crans intermédiaires d’une passe GUI non affichée ne reconstruisent pas les courbes. Le motif complet est dessiné dès la première passe affichée qui voit la nouvelle sélection.

Rouge : −100 coupe la rémanence ; 0 ajoute une faible traînée blanche ; +100 donne une rémanence forte et rouge. L’événement d’attaque amorce la rémanence même si l’enveloppe d’une note courte a disparu entre deux images. Les grains peuvent se détacher de 1 à 5 pixels du trait. Les changements de géométrie effacent l’historique précédent : la rémanence accompagne le jeu, pas le changement de kolam.

Histoire entière 160 × 80, mise à jour plafonnée à 10 Hz et 96 particules maximum. La palette relève les faibles niveaux avant la quantification RGB565. Aucun calcul graphique dans l’audio. Rouge à −100 : calcul de rémanence désactivé.

Cadrage : échelle uniforme fixe augmentée de 2,5 %, décalage de 2 unités vers la gauche et 4 vers le haut, selon le retour du propriétaire. L’échelle reste indépendante de la matrice ; cellules carrées, pas logique 16. Tous les points de repère restent visibles et fixes. Cette correction doit être appréciée sur la dalle physique.

Le transfert n’envoie que `plugins/tanpura.knl`. Presets et firmware non modifiés. Voir VALIDATION.md et le journal SysEx.

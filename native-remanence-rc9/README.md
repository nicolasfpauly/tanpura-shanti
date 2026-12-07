# Tanpura / Kolam — Om et Rémanence 0.4.0-rc9c

OP-1 original / Hundekraft 3.3.2. Version RC9c installée par SysEx et chargement vérifié après redémarrage. Le core et les douze presets Tanpura existants sont conservés. L’appréciation sonore et visuelle sur l’instrument reste à faire.

Le kolam reste entièrement blanc, avec un trait anticrénelé nominal de 4 pixels, ajusté à la référence Figma. Les points du dessin central sont verts ; les points actifs des cadres et satellites sont blancs ; les autres points de la grille sont bleus. Les disques utilisent une couverture arrondie et anticrénelée de 6 × 6 pixels, sans aucune découpe noire. Le pas de 16 pixels et les matrices 1 / 3 / 5 / 7 / 9 restent fixes ; les formes et leurs espaces sont conservés.

Le rouge révèle un Om rouge en arrière-plan, déjà vivant sans note jouée. Sa lumière fluctue doucement. Les notes alimentent des échos rouges du dessin, avec une expansion et une rotation lentes. La rémanence revient à un feedback d'image plus fin, 240 × 120, proche de la première preview Winamp. Les anciens échos restent en place lorsqu'on change de kolam.

Le travail du fond est réparti sur trois rafraîchissements : deux moitiés d'image sont transportées, puis les plages de couleur sont mises en cache. Seules des images terminées sont affichées. Le dessin principal est actualisé indépendamment du fond. La couleur rouge est appliquée aux plages mémorisées sans recalculer l'image entière quand on tourne ce potard.

## Les quatre gestes

- Bleu : matrice et nuage sonore, du pincement net vers une texture plus diffuse.
- Vert : tressage central et battements / désaccord.
- Blanc : espaces, cadre et satellites ; équilibre des harmoniques, plus aéré en montant.
- Rouge : Om, rémanence et résonance. À −100, pas de fond rouge ; le kolam blanc reste complet.

## Six cordes

Le moteur conserve six états de cordes indépendants. L'ancien moteur dépassait le budget Blackfin en polyphonie, ce qui pouvait déclencher la protection de Hundekraft et couper une ancienne voix. Le nouveau utilise douze partiels et quatre résonateurs par corde, un calcul de corde à 22,05 kHz, des banques à 11,025 kHz et une reconstruction linéaire vers le flux natif. Il initialise seulement la portion utile de la corde au pincement. Le coût par corde est constant lorsqu'on ajoute des notes.

L'amplitude et le relâchement restent gouvernés par le T2 natif : pas de remplacement de l'ADSR de l'instrument. Le côté drone gagne progressivement jusqu'à environ +2,3 dB, avec la même réserve polyphonique et le même limiteur par voix. Le timbre évolue légèrement avec ces optimisations ; il reste à écouter sur l'instrument.

## Essais ici

La preview utilise le même code C compilé en WebAssembly pour le dessin et la synthèse. Une petite allocation de six voix et une enveloppe de démonstration remplacent VoiceCtl et le T2 du firmware dans le navigateur. Ce n'est donc pas une émulation complète de l'OP-1. Le bouton « Do → + Sol → accord » permet d'écouter l'ajout progressif de cordes. « Tenir les notes » permet d'ajouter des notes à la souris. Les touches A W S E D F T G Y H U J K jouent aussi.

La vidéo fournie ne contient que le rendu, en 320 × 177, sans commandes autour. Le WAV contient un do à 0 s, un sol à 2 s, puis deux autres notes à 4 et 6 s, avec des relâchements distincts.

## Contenu et installation

`tanpura.knl` est le moteur à transmettre via le Workshop / SysEx lorsque l'OP-1 sera reconnecté. Les presets actuels restent compatibles et ne sont pas réécrits. `source/` contient les sources modifiables et les outils ; `validation/` les rapports et captures. La lecture des rapports distingue les mesures du simulateur d'instructions, les tests C, le navigateur et l'émulateur complet. La fluidité et la polyphonie physiques restent à confirmer par le propriétaire.

Construction native : `python3 tools/build.py --sdk CHEMIN_DU_SDK_3.3.2 --toolchain-bin CHEMIN_BFIN_BIN`. Puis `tools/check-loader.py` avec le même SDK. Aucun SDK, firmware TE, NAND, OTP ou fichier personnel d'instrument n'est inclus dans le paquet.

Vérification C locale : générer d’abord les références avec `python3 tools/generate-raster-bank.py`, puis `python3 tools/check.py`. La preview se reconstruit avec `python3 tools/build-preview.py --clang CHEMIN_WASI_CLANG`. Les bancs Blackfin indiquent les chemins locaux du SDK / simulateur utilisés pour cette validation ; adapter ces chemins sur une autre machine.

RC9b : fin contour sombre du Om appliqué au fond rouge uniquement ; points bleus assombris, même taille. Synthèse, points verts, trait blanc et topologie inchangés.

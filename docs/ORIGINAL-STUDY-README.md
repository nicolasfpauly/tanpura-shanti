# TANPURA / RANGOLI — étude interactive 01

Instrument exploratoire pour le projet OP-1 OG : une note pince une corde ; aucun cycle de notes intégré. Quatre commandes : Pincement / Jawari / Corps / Résonance. Leurs combinaisons construisent un entrelacs inspiré du rangoli autour d'un réseau de points. Les extrêmes du corps ajoutent de la dispersion ; la résonance prolonge la décroissance, sans oscillation autonome.

## Aperçu dans le chat

`rangoli-tanpura.html` est un fragment autonome avec moteur WebAssembly et AudioWorklet inclus, sans requête réseau. Activer le son par un clic, puis jouer au clavier affiché ou A W S E D F T G Y H U J K. Z/X déplacent l'octave, Échap coupe le son. Les boutons Tanpura/Métal/Drone sont des points de départ d'écoute dans cet aperçu.

Le son est une première étude de corde dispersive avec coloration de chevalet asymétrique. Il ne reproduit pas encore un instrument acoustique ou un boîtier Radel validé à l'oreille. Le relâchement de touche du navigateur est provisoire. Le DSP utilise une précision élevée et n'a pas été optimisé pour Blackfin.

## Sources et contrôles

- `src/engine.c` : moteur C entier, six voix et géométrie commune.
- `src/preview.c` : adaptateur navigateur, allocation des voix et relâchement provisoire ; aucun séquenceur.
- `tools/inline.js`, `tools/inline-template.html` : sources éditables de l'aperçu.
- `tools/build-preview.sh`, `tools/build-inline.py` : reconstruction.
- `tools/check.c` : tests des 16 coins des réglages, six voix, bornes et géométrie, avec AddressSanitizer et UndefinedBehaviorSanitizer.

Tests du moteur passés ; chargement du WebAssembly et sortie audio finie/non nulle vérifiés dans Node ; commande Silence vérifiée. Contrôle de syntaxe et références DOM du fragment passé. Vérification Chrome dans le cadre sandbox du guide : activation AudioWorklet réussie, clavier actionné, dessin modifié après sélection Drone, aucune erreur JavaScript et aucun débordement à 360 px. L'audition subjective et le comportement sur le client du chat restent à confirmer par l'utilisateur.

Aucun fichier .knl généré, aucun transfert à l'OP-1. Cible future indiquée par Nicolas : Hundekraft 3.4 beta. Aucune compatibilité firmware revendiquée à ce stade.

Code et dessin originaux de cette étude : GPL-3.0-or-later. La table sinusoïdale est générée mathématiquement. Aucun échantillon sonore ni graphisme extrait du firmware TE n'est inclus.

# Tanpura / Kolam v17 — organique permuté, Corps inversé

Preview uniquement. Interprétation de la demande : échanger Matrice et Complexité dans M5, puis inverser le sens d'Évidement. M1–M4 et le moteur sonore sont conservés.

## M5 · Organique inversé

- Bleu / Pincement → Complexité des entrelacs (groupes d'évitements et variations de leur position).
- Vert / Jawari → Matrice.
- Blanc / Corps → Évidement inversé : valeurs positives densifient, valeurs négatives creusent.
- Orange / Résonance → Durée et ampleur des vibrations locales.
- Shift + bleu → famille de kolam, sans modification sonore.

La densification s'applique après la construction des ornements dans M5 afin que le côté positif puisse aussi remplir les espaces entre les cinq parties. Elle n'est plus bloquée par le masque du preset. Les suppressions de petits circuits isolés et la validation géométrique passent ensuite.

## Résonance

Dans v16, le lien à la traîne sonore reprenait exactement la zone plate ±35 du moteur sonore ; le réglage +26 de l'utilisateur conservait donc la fenêtre visuelle centrale de 1,5 seconde. La nouvelle réponse visuelle combine une composante continue (45 % de la magnitude du réglage) et la courbe sonore d'extrémité (55 %). L'audio lui-même ne change pas.

La durée cible passe ainsi de 1,5 s au centre à environ 2,5 s à ±26, puis à 10 s aux extrêmes. L'amortissement et le plafond d'amplitude évoluent également ; la distance aux points borne toujours le déplacement. L'amplitude reste couplée à l'énergie sonore mesurée. Il n'y a donc aucune vibration sans attaque préalable ni animation globale du kolam.

La durée cible est affichée sous le potard orange. Modifier Résonance ne relance pas la génération géométrique et peut prolonger une excitation récente en cours. Le dessin reste complet, les points et ancrages fixes.

## Vérifications

78 configurations géométriques (trois familles, centres, réglage utilisateur, extrêmes individuels et 16 coins des quatre potards) : enroulement, fermeture, non-contact, absence de petites boucles isolées et de chaînes ondulées. Vérifications explicites de la permutation Matrice/Complexité, du sens de Corps, de la continuité de Résonance près du centre et de son indépendance par rapport à la géométrie.

Cas Corps −70/+70 au centre des autres paramètres : Gouttes 9/37 points, Rotation 9/37, Ornements 17/101.

Chrome : cibles des potards, complexité sans changement des points, matrice modifiée par Jawari, densification par Corps positif, durée affichée et excitation prolongée à +26 puis +100 sans régénération du dessin, clavier et Silence, largeur mobile sans débordement horizontal, aucune erreur JavaScript observée.

État initial : dernière famille et dernières valeurs reçues dans la conversation, Ornements [45,-49,27,26]. Pas de KNL ni modification de firmware. Licences et sources conservées comme dans v16. Contrôle numérique du dessin, sans certification exhaustive des règles traditionnelles.

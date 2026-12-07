# Tanpura / Kolam v16 — M5 Organique et Shift + bleu

Preview uniquement, aucun KNL ni changement de firmware. M1 Direct est conservé tel quel pour comparer ; M2–M4 restent accessibles. Les quatre paramètres sonores et le binaire WebAssembly sont inchangés.

## M5 · Organique

- Pincement : matrice, et attaque visuelle plus lente dans les réglages d'attaque sonore lente.
- Jawari : complexité des entrelacs. La quantité de groupes d'évitements et leur agencement évoluent avec le caractère sonore, en conservant les symétries et les gouttes. Les deux extrêmes enrichissent la modulation sonore et visuelle, avec des placements de virages distincts.
- Corps : évidement/densification des points comme dans M1.
- Résonance : durée et amortissement des vibrations locales ; elle ne modifie plus la géométrie dans M5.

La fonction de caractère utilisée est reprise du moteur C : smoothstep((abs(paramètre)-0,35)/0,65). La traîne sonore augmente aux deux extrêmes de Résonance, pas uniquement aux valeurs positives ; le visuel suit cette particularité. Fenêtre d'excitation maximale : de 1,5 s au centre à 10 s aux extrêmes, avec décroissance progressive. L'amplitude suit en plus la mesure d'énergie réelle du moteur audio, lissée sur 75 ms : la fenêtre est un plafond, pas une garantie de mouvement audible pendant dix secondes.

Les ancrages, croisements de milieu de tronçon et points restent fixes. L'amplitude est bornée par la distance aux points, et seul un nombre limité de tronçons est déformé. Le dessin reste complet. Les groupes vibrants sont réassignés aux nouveaux tronçons lorsque Jawari change le motif, sans supprimer toute l'excitation en cours. Modifier uniquement Résonance ne relance pas le générateur. Au maximum six attaques sont mémorisées ; une montée de Résonance peut prolonger une excitation récente encore liée à une traîne sonore.

## Kolam / Shift + bleu

Un cinquième contrôle de preview, distinct des quatre principaux, représente la commande secondaire envisagée sur l'OP-1 : Gouttes / Rotation / Ornements. Il change seulement le kolam, en conservant les quatre valeurs sonores et les notes maintenues. Les anciens boutons de famille qui remettaient les paramètres au centre sont retirés. La future affectation physique n'est pas encore implémentée ni validée sur l'OP-1.

Le démarrage propose M5 avec la dernière famille et les quatre valeurs transmises dans le chat : Ornements, [0,38,3,38]. L'état sauvegardé v16 prend ensuite la priorité. M1 reste à un clic pour comparer.

## Vérifications

42 configurations de M5 (trois familles, sept positions de Jawari, deux positions de Corps) : géométrie validée, aucun petit circuit isolé ni chaîne ondulée. Aux réglages centraux de Corps et Matrice, Jawari fait passer Gouttes de 14 à 24 évitements et Ornements de 0 à 28 dans le relevé testé.

Chrome : cinq ranges dont quatre commandes audio, sélecteur Shift + bleu sans changement des commandes envoyées au son ; vibration centrale éteinte après 1,8 s, vibration aux extrêmes de Résonance encore active après 2,2 s ; suiveur d'énergie non nul ; Résonance sans régénération du motif ; modification de Jawari avec conservation d'une excitation en cours ; M1 et M5 commutables ; affichage mobile sans débordement horizontal, aucune erreur JavaScript observée.

Réduction des animations respectée. Silence/Panic efface les excitations. Moteur sonore et licences conservés comme dans v14/v15. Contrôle numérique du dessin, pas certification exhaustive des règles traditionnelles du kolam ; appréciation finale du lien sonore/visuel à faire avec l'utilisateur.

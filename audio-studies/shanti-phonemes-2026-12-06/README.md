# Tanpura / Shanti — huit maquettes d'écoute

Ces extraits sont des prototypes audio calculés hors ligne. Ils combinent les
cordes du moteur natif RC9c/RC2 avec une nouvelle excitation vocale, des formants
mobiles et une petite ambiance stéréo commune. Aucun changement n'a été effectué
sur l'OP-1. Le rendu et le coût de cette synthèse sur l'instrument restent à valider.
Ce ne sont ni des samples de chanteurs ni des extraits de Charanjit Singh.

## Quatre potards proposés

| Couleur | Visuel | Audio |
|---|---|---|
| Bleu — Harmonie | Pyramide de riz bleu et valeur 0–99 | Densité et richesse des harmoniques |
| Vert — Corps | Matrice 1 / 3 / 5 / 7 / 9 à pas fixe | Corps du résonateur, ampleur et battements discrets |
| Blanc — Bouche | Kolams, tressages et évidements | Position A → AU → MM |
| Rouge — Souffle | Om, flamme et rémanence | Dosage du chant, durée de résonance et mouvement lent des phonèmes |

Le volume de chaque note reste contrôlé par son enveloppe. Les notes possèdent
des états de corde, d'oscillateur, de filtres et d'articulation distincts. Le
mouvement sonore n'entraîne aucune reconstruction animée de la géométrie.

## Extraits

Les positions ci-dessous utilisent la course -100 à +100. Les articulations
tenues 4–6 isolent les phonèmes pour comparaison. Le 7 teste une articulation
unique AUM ; le 8 un LFO lent indépendant pour chaque note. Le choix final de
l'articulation et de son lien au rouge n'est pas figé par ces maquettes.

| Extrait | Bleu | Vert | Blanc | Rouge | Durée |
|---|---:|---:|---:|---:|---:|
| Cordes du matin | 0 | -45 | -100 | -100 | 25 s |
| Harmonium de nuit | 0 | +45 | -65 | -15 | 29 s |
| Cordes de velours | +60 | +65 | -40 | +5 | 29 s |
| A — Lumière | +35 | +35 | -100 | +40 | 29 s |
| AU — Suspension | +45 | +65 | 0 | +40 | 29 s |
| MM — Bourdon | +10 | +75 | +100 | +40 | 29 s |
| AUM — Une respiration | +40 | +35 | -100 | +100 | 30 s |
| Shanti — Cinq cordes chantantes | +70 | +75 | -100 | +100 | 36 s |

Dans le dernier extrait, do, mi bémol, sol, si bémol et ré entrent séparément à
0,4 / 3,3 / 6,2 / 9,1 / 12 secondes. Chaque note poursuit son articulation quand
la suivante commence. La respiration cyclique est douce et bidirectionnelle
A → AU → MM → AU → A ; l'AUM unique de l'extrait 7 reste à bouche fermée en fin.

Les volumes sont rapprochés autour de -18 LUFS, sans saturation numérique. Le
traitement reste commun aux huit fichiers. Le dossier output contient WAV PCM16
44,1 kHz et MP3 192 kb/s ; les .raw.wav sont les masters float non normalisés.

Sources : render.c, finish.py ; paramètres et partitions : studies.json.
Reproduction : compiler render.c avec les includes du host RC11, exécuter render,
puis `python3 finish.py`. Contrôle indépendant : `python3 qa_audio.py output`.

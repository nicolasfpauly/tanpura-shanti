# Tanpura / Kolam v15 — mappings comparables

Quatre potards fixes pour l'audio : Pincement, Jawari, Corps, Résonance. Leur rôle visuel apparaît sous chaque potard et change avec les quatre boutons de mapping. Le moteur sonore, le clavier, les presets de son, les vibrations locales, les points fixes et la suppression des petits circuits isolés restent ceux de v14.

| Mapping | Matrice pilotée par | Évitements par | Évidement par | Détachement par |
|---|---|---|---|---|
| M1 · Direct | Pincement | Jawari | Corps | Résonance |
| M2 · Attaque → gouttes | Corps | Pincement | Jawari | Résonance |
| M3 · Résonance → taille | Résonance | Jawari | Pincement | Corps |
| M4 · Jawari → séparation | Corps | Résonance | Pincement | Jawari |

Les boutons de mapping conservent les valeurs des quatre commandes, la famille et les notes maintenues. Aucun message de contrôles n'est renvoyé au moteur audio lors d'un changement de mapping, y compris lors du retour de l'état sauvegardé par l'hôte. Seule la géométrie est recalculée ; la correspondance est sauvegardée avec son identifiant M1–M4 et son nom pour les retours utilisateur.

À défaut d'état v15 sauvegardé, les valeurs initiales reprennent le dernier état v14 transmis dans la conversation : −75, −100, −100, +100, famille Gouttes. Ainsi les mappings montrent immédiatement des effets différents. Le son ne démarre qu'après un geste utilisateur. Les familles et presets sonores ont le même comportement qu'en v14.

Validation : 24 compositions (quatre mappings × trois familles × deux réglages dissymétriques), enroulement, fermeture, non-contact, aucune petite boucle isolée ni chaîne ondulée. Chrome : quatre formes distinctes aux mêmes valeurs, correspondances affichées exactes, quatre ranges et 25 touches ; valeurs audio inchangées, aucun message de contrôles supplémentaire et note maintenue lors du passage M1–M4. Changer ensuite un potard envoie bien une nouvelle commande sonore. Mise en page à 340 px inspectée sans débordement ; aucune erreur JavaScript.

Aucun KNL ni firmware modifié. Sources sonores et licence de Kolam Maker conservées comme dans v14.

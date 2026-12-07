# Validation — 0.4.0-rc5

## Géométrie, couleur et points

Banc C sous AddressSanitizer et UndefinedBehaviorSanitizer : réussi. 177 éléments, 20 955 combinaisons de commandes, 11 880 caches dalle/commandes sur 320/376/400. Même catalogue de points et de chemins ; seul le pinceau de couverture passe de 256 à 288 en Q8 (environ +0,25 de largeur totale). 31 blocs de pixels uniques, couverture anticrénelée sur 16 niveaux, écart maximal 8/255 avec la nouvelle référence épaissie. Aucun calcul de courbe à l'exécution.

Centre vert uni, cadre détaché et satellites blancs : contrôlés par lecture de pixels sans activité de poudre. Les zones latérales et les quatre ornements n'ont aucun pixel de trait vert. Le cache reste inchangé aux trois positions du rouge et pendant les notes. Chaque point actif possède un pavé bleu exactement deux pixels logiques de large et de haut, vérifié sur les trois panneaux. Pas de grille inactive dessinée.

## Rémanence et budget

80 × 40 cellules, échange des tampons par pointeurs, particules limitées à 48. Six grains précalculés par cellule en jeu léger, quatre pendant les accords de trois voix ou plus, deux si le governor Hundekraft signale une charge élevée. Couleurs de l'historique et de toutes les particules purement rouges, y compris pendant les notes. Densité et durée supérieures à RC4 ; extinction naturelle au repos vérifiée.

L'historique et les positions des particules sont conservés bit pour bit lors des changements de dessin et des rechargements de page. Les passes record ne peignent pas et le retour n'effectue qu'une étape de simulation. Accords de six voix, changements de kolam répétés et rechargements de page : réussis.

Stress local six voix et changements de dessin : 16298 écritures natives en moyenne par image contre 79289 dans RC3, soit 79.4 % de moins. Maximum 18094 contre 84780. Compter des écritures sur le Mac ne mesure pas les FPS sur la dalle physique.

## Audio et chargeur

Source audio identique octet par octet à RC4, hash enregistré dans audio-source-validation.json. Sorties identiques à RC3 au bleu complémentaire sur cinq positions et une/quatre/six voix. Accords successifs et octaves : aucune saturation du bus dans les cas testés, six attaques indépendantes. T2 conservé (flag 0x40).

KNL : 96432 octets ; BSS : 341108 octets. CRC et relocalisations du chargeur C officiel comparés à Python à deux adresses. Trois imports déjà pris en charge par le core : pas des potards, hash écran, charge graphique.

Les captures sont issues du C compilé sur Mac. Fluidité perçue avec les accords, lisibilité sur la dalle et passage au séquenceur restent à confirmer par le propriétaire. Le journal SysEx distingue réception CRC, T1 et vérification du moteur chargé.

## Installation physique

KNL reçu par SysEx avec CRC confirmé, T1 appliqué et relecture après redémarrage réussie : `0.4.0-rc5`, `loaded`, 96 432 octets, CRC d'en-tête `f370d4c6`. SHA-256 `ce6f602ca67214222d6fb68bf50a0c42d46fbec892df695ea4affa2b00684df3`. Inventaire des douze presets identique et CRC du core `9545985d` inchangé. Aucun preset ni firmware envoyé. Lisibilité et fluidité perçue pendant les accords : à confirmer par le propriétaire.

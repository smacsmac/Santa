# Santa's Jetpack

Un jeu d'action de Noël dans l'esprit du SNES, en 640×360 (2,5 fois la résolution d'origine), jouable dans le navigateur.

![Écran titre](preview.png)

**Jouer :** https://smacsmac.github.io/Santa/

## Commandes

| Action | Clavier | Pavé numérique (joueur 2) | Manette | Tactile |
| --- | --- | --- | --- | --- |
| Avancer et reculer | Flèches ou ZQSD / WASD | 4 et 6 | Croix ou stick | Pouce gauche |
| Sauter, puis voler en gardant appuyé | Espace (ou K) | 0 | A ou Y | Bouton rouge |
| Faire une culbute | C (ou V, J) | . ou 3 | B ou RB | Bouton bleu |
| Coup de sabre laser | X (ou L) | Entrée ou + | X ou RT | Bouton vert |
| Valider | Entrée ou Espace | 0 | A ou Start | Toucher |
| Pause, ou passer une cinématique | Entrée ou Échap | | Start | En haut à droite |
| Couper le son / plein écran | M / F | | | |

À deux : deux manettes, une manette et le clavier, ou le clavier et le pavé numérique.

## Niveau 0 : L'échappée

Santa s'évade de la prison des manchots, retrouve son jetpack, traverse une fenêtre et atterrit sous les tropiques. Sur la plage, un temple cache un sabre laser et une princesse enfermée dans une cellule.

- **5 cœurs.** Les étoiles lumineuses servent de points de passage ; on peut recommencer autant de fois qu'on veut.
- **Culbute** : elle passe sous les herses et les boules de neige lancées tout droit, et renverse les manchots. Sauter pendant une culbute donne de l'élan.
- **Caisses** : sauter dessus (ou rouler dedans) les casse, le fruit rend un cœur. **50 bonbons** en rendent un aussi.
- **Manchots** : on les évite, on leur saute sur la tête ou on les renverse. Avec un casque pointu, seule la culbute marche ; les crabes, eux, pincent quand on roule.
- **Jetpack** : le réservoir se vide en une seconde et demie de vol et se recharge en une seconde les pieds au sol. En l'air aussi, il reprend son souffle dès qu'on lâche le bouton un instant, mais chaque fois un peu moins (la barre raccourcit jusqu'au prochain atterrissage). Avec le bon rythme, on reste en l'air deux fois plus longtemps. Pendant la grande traversée du ciel, monter consomme et plonger remplit.
- **Chocolat chaud** : quelques secondes de vol illimité.
- **5 elfes** sont en cage : un bouton rouge ouvre chaque cage. Ils attendent Santa sur le bateau.
- **Sabre laser** : neuf couleurs au choix. Il coupe les lianes, allume les cristaux, brise les statues, renverse les manchots et renvoie les boules de neige.
- **La princesse** saute plus haut que Santa, avec son propre jetpack et son propre sabre. Elle suit Santa toute seule ; dès que le deuxième joueur appuie sur un bouton, c'est lui qui la joue. Un héros qui perd tous ses cœurs revient dans une boule de verre tant que l'autre est debout.
- **Une fois la princesse sauvée**, on peut la choisir au menu, jouer à deux dès le début et rejouer le niveau avec les sabres. Le temple reste alors fermé.

## Où en est le jeu

- [x] Écran titre, choix du personnage, musique et effets sonores
- [x] Niveau 0 : L'échappée, avec le temple de la plage
- [x] Deux héros, mode 2 joueurs, choix du niveau, partie sauvegardée
- [x] Options : langue (français / anglais) et son
- [ ] Niveau 1 : Le bateau

## Organisation du code

Aucune installation ni compilation : du JavaScript simple. Tous les dessins et tous les sons sont générés par le code au démarrage.

- `src/main.js` : démarrage, boucle de jeu, changement d'écran
- `src/scenes/` : un fichier par écran, et `backdrop.js` pour tout ce qui bouge dans le village
- `src/stage/` : le niveau (`level.js` = plan des salles, `player.js` = mouvements des héros, `team.js` = le duo et le partenaire automatique, `saber.js` = sabres laser, `foes.js` = ennemis, `things.js` et `relics.js` = objets et pièges, `story.js` = cinématiques, `flight.js` = vol, `finale.js` = fin)
- `src/art/` : village, Santa, princesse, portraits, logo, villageois, prison, usine, île, temple. Les décors du niveau sont peints en arrière-plan (`worker.js`) pendant les menus
- `src/audio/` : instruments, musique, moteur sonore
- `src/core/` : outils de dessin pixel art, police, commandes, particules, sauvegarde

Pour l'essayer sur son ordinateur :

```bash
python3 -m http.server 8000
```

puis ouvrir http://localhost:8000.

## Musique

Arrangements originaux d'airs du domaine public : « Shchedryk » (titre), « God Rest Ye Merry, Gentlemen » (prison et directeur), « Deck the Halls » (usine), « Jingle Bells » (île), « We Three Kings » (temple) et « Douce nuit » (cellule et bateau). Le reste est original.

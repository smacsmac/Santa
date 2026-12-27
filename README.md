# Santa's Jetpack

Un jeu d'action de Noël dans l'esprit du SNES, en 640×360 (2,5 fois la résolution d'origine), jouable dans le navigateur.

![Écran titre](preview.png)

**Jouer :** https://smacsmac.github.io/Santa/

## Commandes

| Action | Clavier | Manette | Tactile |
| --- | --- | --- | --- |
| Se déplacer (4 directions) | Flèches ou ZQSD / WASD | Croix ou stick | Pouce gauche |
| Sauter, puis voler en gardant appuyé | Espace (ou X, K) | A ou Y | Bouton rouge |
| Faire une culbute | C (ou V, J) | B, X ou RB | Bouton bleu |
| Valider | Entrée ou Espace | A ou Start | Toucher |
| Pause, ou passer une cinématique | Entrée ou Échap | Start | En haut à droite |
| Couper le son / plein écran | M / F | | |

## Prologue : L'échappée

Santa s'évade de la prison des manchots, retrouve son jetpack, traverse une fenêtre et atterrit sous les tropiques.

- **5 cœurs.** Les étoiles lumineuses servent de points de passage ; on peut recommencer autant de fois qu'on veut.
- **Culbute** : elle passe sous les herses et les boules de neige lancées tout droit, et renverse les manchots. Sauter pendant une culbute donne de l'élan.
- **Caisses** : sauter dessus (ou rouler dedans) les casse, le fruit rend un cœur. **50 bonbons** en rendent un aussi.
- **Manchots** : on les évite, on leur saute sur la tête ou on les renverse. Avec un casque pointu, seule la culbute marche ; les crabes, eux, pincent quand on roule.
- **Jetpack** : le réservoir se vide en une seconde et demie de vol et se recharge en une seconde, mais seulement les pieds au sol.
- **Chocolat chaud** : quelques secondes de vol illimité.
- **5 elfes** sont en cage : un bouton rouge ouvre chaque cage. Ils attendent Santa sur le bateau.

## Où en est le jeu

- [x] Écran titre, choix du personnage, musique et effets sonores
- [x] Prologue : L'échappée
- [x] Options : langue (français / anglais) et son
- [ ] Étage 1
- [ ] Mode 2 joueurs (verrouillé)

## Organisation du code

Aucune installation ni compilation : du JavaScript simple. Tous les dessins et tous les sons sont générés par le code au démarrage.

- `src/main.js` : démarrage, boucle de jeu, changement d'écran
- `src/scenes/` : un fichier par écran, et `backdrop.js` pour tout ce qui bouge dans le village
- `src/stage/` : le niveau (`level.js` = plan des salles, `player.js` = mouvements de Santa, `foes.js` = ennemis, `things.js` = objets et pièges, `story.js` = cinématiques, `flight.js` = vol, `finale.js` = fin)
- `src/art/` : village, Santa, portraits, logo, villageois, prison, usine, île. Les décors du niveau sont peints en arrière-plan (`worker.js`) pendant les menus
- `src/audio/` : instruments, musique, moteur sonore
- `src/core/` : outils de dessin pixel art, police, commandes, particules

Pour l'essayer sur son ordinateur :

```bash
python3 -m http.server 8000
```

puis ouvrir http://localhost:8000.

## Musique

Arrangements originaux d'airs du domaine public : « Shchedryk » (titre), « God Rest Ye Merry, Gentlemen » (prison et directeur), « Deck the Halls » (usine), « Jingle Bells » (île) et « Douce nuit » (cellule et bateau). Le reste est original.

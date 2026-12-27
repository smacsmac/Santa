# Santa's Jetpack

Un jeu d'action de Noël dans l'esprit du SNES, en 640×360 (2,5 fois la résolution d'origine), jouable dans le navigateur.

![Écran titre](preview.png)

**Jouer :** https://smacsmac.github.io/Santa/ (une fois GitHub Pages activé)

## Commandes

| Action | Clavier | Manette | Souris / tactile |
| --- | --- | --- | --- |
| Se déplacer | Flèches ou ZQSD / WASD | Croix ou stick | Survoler |
| Valider | Entrée ou Espace | A ou Start | Cliquer / toucher |
| Retour | Échap | B | Toucher « BACK » |
| Couper le son | M | | |
| Plein écran | F | | |

## Où en est le jeu

- [x] Écran titre : village animé, neige, menu 1P / 2P / Options
- [x] Choix du personnage : Santa disponible, cinq héros verrouillés
- [x] Musique et effets sonores
- [ ] Étage 1
- [ ] Mode 2 joueurs (verrouillé)
- [ ] Contenu du menu Options

## Organisation du code

Aucune installation ni compilation : du JavaScript simple. Tous les dessins et tous les sons sont générés par le code au démarrage.

- `src/main.js` : démarrage, boucle de jeu, changement d'écran
- `src/scenes/` : un fichier par écran, et `backdrop.js` pour tout ce qui bouge dans le village
- `src/art/` : village, Santa, portraits, logo, villageois
- `src/audio/` : instruments, musique, moteur sonore
- `src/core/` : outils de dessin pixel art, police, commandes, particules

Pour l'essayer sur son ordinateur :

```bash
python3 -m http.server 8000
```

puis ouvrir http://localhost:8000.

## Musique

Le thème reprend le motif traditionnel ukrainien « Shchedryk » (Mykola Leontovych, 1916, domaine public). Le reste est original.

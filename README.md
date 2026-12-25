# Programme d'échecs

Programme d'entraînement aux échecs, en français : échiquier d'analyse avec Stockfish, parties contre l'ordinateur (Stockfish ou Maia, un moteur qui joue comme un humain), entraînement aux ouvertures, leçons, exercices et carnet de coaching.

Il existe en deux versions, avec le même code (dossier `app/`) :

| | Page web (`app/`) | Application Windows |
|---|---|---|
| Lancement | un navigateur, via un serveur | double-clic sur `ProgrammeEchecs.exe` |
| Progression | dans le navigateur, avec sauvegarde manuelle | **dans un fichier**, enregistré automatiquement |
| Internet | pas nécessaire, sauf pour importer des parties Chess.com et Lichess | idem |

Pour découvrir l'outil sans rien importer, le bouton **Découvrir avec un exemple** (accueil ou Coaching) affiche le carnet d'un élève inventé : 4 parties commentées et 8 exercices. **Quitter l'exemple** l'efface en un clic.

## Application Windows

### Utiliser la version compilée

1. Télécharger `ProgrammeEchecs-windows.zip` (onglet **Releases** du dépôt, ou **Actions**).
2. Clic droit sur le fichier téléchargé > **Propriétés** > cocher **Débloquer** > OK. Ça évite les avertissements de Windows sur chaque fichier.
3. Extraire l'archive où tu veux, par exemple dans `Documents\Applications`, puis lancer `ProgrammeEchecs\ProgrammeEchecs.exe`.
4. Pour un raccourci : clic droit sur `ProgrammeEchecs.exe` > **Afficher d'autres options** > **Envoyer vers** > **Bureau**.

Au premier lancement, Windows peut afficher **« Windows a protégé votre ordinateur »**, parce que le programme n'est pas signé. Il faut cliquer sur **Informations complémentaires**, puis sur **Exécuter quand même**.

La fenêtre est ouverte avec **Microsoft Edge en mode application** (sans barre d'adresse ni onglets), présent sur tous les Windows 10 et 11. À défaut, le programme utilise Chrome, sinon le navigateur par défaut.

### Où est ma progression ?

- Elle est dans `Documents\Programme d'échecs\progression.json`, écrit à chaque changement.
- Une copie datée est gardée chaque jour dans `Documents\Programme d'échecs\copies\` (les 14 dernières).
- La page **Sauvegarde et restauration** de l'application affiche ce chemin et propose un bouton **Ouvrir le dossier**.
- Le fichier a le même format qu'une sauvegarde téléchargée depuis la page web. On peut donc passer de l'un à l'autre avec **Restaurer depuis un fichier**.

Si le dossier Documents est synchronisé par OneDrive, ce qui est souvent le cas, la progression l'est aussi. Pour utiliser un autre dossier, il faut lancer le programme avec l'option `--donnees`. Par exemple, dans un raccourci :

```
"C:\...\ProgrammeEchecs.exe" --donnees "D:\Dropbox\Échecs"
```

On peut aussi définir la variable d'environnement `PROGRAMME_ECHECS_DONNEES`.

Les données techniques de la fenêtre (profil Edge dédié, cache du moteur Maia, journal d'erreurs `journal.txt`) sont dans `%LOCALAPPDATA%\ProgrammeEchecs`. Elles peuvent être effacées sans perte de progression.

### Lancer sans compiler (Python installé)

Il faut avoir installé Python 3.10 ou plus récent (<https://www.python.org>, cocher « Add python.exe to PATH »). Il suffit ensuite de double-cliquer sur **`lancer.bat`**. Aucune bibliothèque n'est à installer.

En ligne de commande :

```
python programme_echecs.py                 # fenêtre de l'application
python programme_echecs.py --navigateur    # dans le navigateur par défaut
```

### Compiler le .exe

- **Sur son PC** : double-cliquer sur **`build.bat`**. Le résultat est dans `dist\ProgrammeEchecs\`, avec l'archive `dist\ProgrammeEchecs-windows.zip` à partager.
- **Avec GitHub, sans rien installer** :
  1. Dans l'onglet **Actions**, choisir **Application Windows**, puis **Run workflow**. Le .zip apparaît dans les **Artifacts** de l'exécution.
  2. Autre possibilité : créer une version avec `git tag v1.0.0` puis `git push --tags`. Le .zip est alors joint automatiquement à une **Release**.

## Exercice « Que menace l'adversaire ? »

Dans **Exercices**, cet exercice propose des séries de 10 positions. L'adversaire vient de jouer : il faut jouer à sa place le coup qu'il menace, ou répondre « Aucune menace ». La correction montre la menace et la meilleure réponse, puis un bilan donne le score par type de menace. La série en cours est enregistrée : on la reprend où on l'avait laissée.

Les positions (`app/js/data-menaces.js`) viennent de parties que Maia a jouées contre elle-même, à un niveau de 800 à 1300. Elles ont été vérifiées par Stockfish 19.

## Commentaires par une IA

Le programme analyse lui-même les parties avec Stockfish. Une IA de ton choix (Claude, ChatGPT, Gemini, Le Chat…) peut ensuite les commenter, par simple copier-coller : la page n'envoie rien elle-même et aucune clé n'est nécessaire.

1. **Commenter une partie.** Dans **Analyse**, charge la partie, puis clique sur **Lancer la revue**. Clique ensuite sur **Faire commenter par une IA** :
   - copie la demande et colle-la dans l'IA ;
   - copie toute sa réponse et colle-la dans la page.

   Les commentaires sont vérifiés : une phrase qui cite un coup que Stockfish n'a pas calculé est écartée.
2. **Ranger la partie dans le carnet.** Le bouton **Ajouter au carnet** crée la fiche de la partie, avec ses erreurs, ses points forts et des exercices tirés des moments clés. Tout est calculé par le programme, les commentaires de l'IA s'y ajoutent seulement. Pour un premier utilisateur, le carnet se crée tout seul.
3. **Faire le bilan.** Dans le **Carnet de coaching**, le bouton **Bilan de mes parties** demande à l'IA une mise à jour du profil, des priorités et de la routine. Le programme vérifie la proposition (liens vers des leçons et exercices existants, coups cités), puis l'affiche. Elle n'est appliquée qu'après validation, et on peut l'annuler.

Dans claude.ai, la page peut aussi demander directement à Claude, sans copier-coller.

## Page web seule

La page doit être servie par un serveur : un double-clic sur `index.html` ne suffit pas, à cause des moteurs et des fichiers .wasm.

```
cd app
python -m http.server 8000      # puis ouvrir http://localhost:8000
```

Elle est aussi en ligne grâce à GitHub Pages : <https://mathieubdy.github.io/Chess-Trainer/>. Le workflow « Page web (GitHub Pages) » la republie à chaque modification du dossier `app/`. Dans cette version en ligne, la progression reste dans le navigateur : pense à la page **Sauvegarde et restauration**.

Pour activer Pages sur un autre dépôt : **Settings > Pages > Source : GitHub Actions**, puis lancer le workflow depuis l'onglet **Actions**.

## Comment ça marche

- `programme_echecs.py` sert le dossier `app/` sur `http://127.0.0.1:8765`, visible uniquement depuis l'ordinateur, puis l'ouvre dans une fenêtre Edge en mode application, avec un profil dédié. Le programme s'arrête quand la fenêtre est fermée.
- `app/js/stockage.js` est chargé avant les autres scripts :
  - au démarrage, il remplit le stockage de la fenêtre à partir de `progression.json` ;
  - ensuite, il renvoie chaque modification au programme, qui réécrit le fichier de façon atomique.
- Hors de l'application (navigateur, GitHub Pages, claude.ai), ce script ne fait rien.
- L'API locale n'accepte que des requêtes adressées à `127.0.0.1` et portant un jeton tiré au hasard à chaque lancement. Un site web ouvert ailleurs ne peut donc pas modifier la progression.

## Mettre à jour la page

La page est développée dans Claude (artifact « Programme d'échecs »). Pour mettre à jour l'application, il faut :
1. remplacer le contenu du dossier `app/` par les nouveaux fichiers de la page, en gardant `js/stockage.js` s'il n'y est pas ;
2. recompiler.

## Confidentialité

Ce dépôt ne contient pas de dossier de coaching personnel : le Carnet de coaching démarre vide. Pour en charger un, importe ton fichier `dossier.json` depuis le Carnet. Il est alors gardé avec ta progression. On peut aussi placer un `dossier.json` dans le dossier `app/` avant de compiler, mais il ne faut pas le publier dans un dépôt public s'il contient des données personnelles.

## Licences

L'ensemble est distribué sous **GPL-3.0** (voir `LICENSE.txt`), comme Stockfish et chessground qu'il contient. Les autres composants (chess.js, onnxruntime-web, maia3-js, polices) et leurs licences sont listés dans `app/vendor/LICENCES.md`.

# GameHub — Separate Login + Personal Game History

## Run locally
1. Extract this folder and open it in VS Code.
2. Open Terminal in the folder containing `package.json`.
3. Run `npm install` and then `npm start`.
4. Open http://localhost:3000 (do not use Live Server).

## Pages
- `/` Login / Create Account
- `/game` Games page (login required)
- `/history` Personal game history (login required)

## History
Completed game results are saved in `data/game-history.json`, associated with the signed-in user's ID. The history page shows games played, number of recorded wins, best score, and latest score. A few games have a natural win condition (e.g. Tic Tac Toe, Memory Match, Number Guess); score-based arcade games record scores but do not increment wins because they do not have a defined win condition. Reaction Test stores milliseconds, where lower is better.

This file-based local project is for learning/demo use only, not public production hosting.

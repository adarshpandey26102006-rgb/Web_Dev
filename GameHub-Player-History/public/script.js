/* =====================================================
   GameHub - script.js
   1. Helper functions
   2. The 10 games (one function per game)
   3. Game list, cards and pop-up window
   4. Mobile menu, theme toggle, active nav link
   ===================================================== */

/* ---------- 1. HELPERS ---------- */

// Create one HTML element: tag, CSS class, text inside it, and click action
function createElement(tag, className, text, onClick) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text != null) element.textContent = text;
  if (onClick) element.onclick = onClick;
  return element;
}

function byId(id) {
  return document.getElementById(id);
}

// Save this signed-in user's completed game result to the local backend.
function saveGameResult(gameName, score, won) {
  fetch("/api/history", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ gameName, score, won }),
  }).catch((error) => console.error("Could not save game result:", error));
}

// Random whole number from 0 to (max - 1)
function randomInt(max) {
  return Math.floor(Math.random() * max);
}

// Every timer is saved here so we can stop all of them when a game closes
let activeTimers = [];

// repeat = true -> runs again and again, repeat = false -> runs once
function startTimer(callback, milliseconds, repeat) {
  const id = repeat
    ? setInterval(callback, milliseconds)
    : setTimeout(callback, milliseconds);
  activeTimers.push(id);
  return id;
}

// Stops all timers and keyboard controls of the previous game
function stopEverything() {
  activeTimers.forEach((id) => {
    clearInterval(id);
    clearTimeout(id);
  });
  activeTimers = [];
  document.onkeydown = null;
}

/* ---------- 2. GAMES ---------- */
/* Every game gets "box", the empty area inside the pop-up where it draws itself */

// Game 1: Tic Tac Toe (you are X, computer is O)
function startTicTacToe(box) {
  const board = Array(9).fill("");
  let gameOver = false;

  const statusText = createElement("p", "status", "Your turn (X)");
  const grid = createElement("div", "grid grid-3");
  box.append(statusText, grid);

  const winningLines = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8], // rows
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8], // columns
    [0, 4, 8],
    [2, 4, 6], // diagonals
  ];

  function hasWon(player) {
    return winningLines.some((line) => line.every((i) => board[i] === player));
  }

  function drawBoard() {
    grid.innerHTML = "";
    board.forEach((mark, index) => {
      grid.append(
        createElement("button", "cell", mark, () => playerMove(index)),
      );
    });
  }

  function finish(message) {
    if (gameOver) return;
    gameOver = true;
    const playerWon = hasWon("X");
    saveGameResult("Tic Tac Toe", playerWon ? 1 : 0, playerWon);
    statusText.textContent = message;
    drawBoard();
  }

  // Computer first tries to win, then tries to block you, otherwise picks randomly
  function chooseComputerMove() {
    const emptySquares = [];
    board.forEach((mark, index) => {
      if (!mark) emptySquares.push(index);
    });
    for (const player of ["O", "X"]) {
      for (const index of emptySquares) {
        board[index] = player;
        const wins = hasWon(player);
        board[index] = "";
        if (wins) return index;
      }
    }
    return emptySquares[randomInt(emptySquares.length)];
  }

  function playerMove(index) {
    if (board[index] || gameOver) return;
    board[index] = "X";
    if (hasWon("X")) return finish("You win! 🎉");
    if (!board.includes("")) return finish("Draw!");

    board[chooseComputerMove()] = "O";
    if (hasWon("O")) finish("Computer wins 🤖");
    else if (!board.includes("")) finish("Draw!");
    else drawBoard();
  }

  drawBoard();
}

// Game 2: Memory Match (flip two cards, find all 8 pairs)
function startMemory(box) {
  const animals = [..."🐶🐱🦊🐼🐸🐵🦁🐯"];
  const cards = [...animals, ...animals].sort(() => Math.random() - 0.5);
  let flippedCards = [];
  let moves = 0;
  let pairsFound = 0;
  let locked = false; // true while two wrong cards are showing

  const statusText = createElement("p", "status", "Moves: 0");
  const grid = createElement("div", "grid grid-4");
  box.append(statusText, grid);

  cards.forEach((animal) => {
    const card = createElement("button", "cell", "?", () => {
      if (locked || card.dataset.open) return;

      card.textContent = animal;
      card.dataset.open = "1";
      flippedCards.push(card);
      if (flippedCards.length < 2) return;

      moves++;
      statusText.textContent = "Moves: " + moves;

      if (flippedCards[0].textContent === flippedCards[1].textContent) {
        pairsFound++;
        flippedCards = [];
        if (pairsFound === 8) {
          statusText.textContent = "You won in " + moves + " moves! 🎉";
          saveGameResult("Memory Match", pairsFound, true);
        }
      } else {
        locked = true;
        startTimer(() => {
          flippedCards.forEach((c) => {
            c.textContent = "?";
            delete c.dataset.open;
          });
          flippedCards = [];
          locked = false;
        }, 700);
      }
    });
    grid.append(card);
  });
}

// Game 3: Snake (arrow keys or on-screen buttons)
function startSnake(box) {
  const CELLS = 15; // board is 15 x 15 cells
  const CELL_SIZE = 20; // each cell is 20 pixels

  const canvas = createElement("canvas");
  canvas.width = canvas.height = CELLS * CELL_SIZE;
  const ctx = canvas.getContext("2d");
  const statusText = createElement("p", "status", "Score: 0");
  const controls = createElement("div", "pad");
  box.append(statusText, canvas, controls);

  let snake = [[7, 7]]; // list of [x, y], first item is the head
  let direction = [1, 0];
  let food = [3, 3];
  let score = 0;
  let dead = false;

  function turn(dx, dy) {
    // Snake cannot turn back into itself
    if (snake.length > 1 && direction[0] === -dx && direction[1] === -dy)
      return;
    direction = [dx, dy];
  }

  [
    ["⬆️", 0, -1],
    ["⬅️", -1, 0],
    ["⬇️", 0, 1],
    ["➡️", 1, 0],
  ].forEach(([label, dx, dy]) => {
    controls.append(createElement("button", "btn", label, () => turn(dx, dy)));
  });

  const keyDirections = {
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
  };
  document.onkeydown = (event) => {
    const move = keyDirections[event.key];
    if (move) {
      event.preventDefault();
      turn(move[0], move[1]);
    }
  };

  function draw() {
    ctx.fillStyle = "#111";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#f87171"; // food
    ctx.fillRect(food[0] * CELL_SIZE, food[1] * CELL_SIZE, 18, 18);
    ctx.fillStyle = "#4ade80"; // snake
    snake.forEach(([x, y]) =>
      ctx.fillRect(x * CELL_SIZE, y * CELL_SIZE, 18, 18),
    );
  }

  function step() {
    if (dead) return;

    // New head position (walls wrap around to the other side)
    const head = [
      (snake[0][0] + direction[0] + CELLS) % CELLS,
      (snake[0][1] + direction[1] + CELLS) % CELLS,
    ];

    if (snake.some(([x, y]) => x === head[0] && y === head[1])) {
      dead = true;
      statusText.textContent = "Game over! Score: " + score;
      saveGameResult("Snake", score, false);
      return;
    }

    snake.unshift(head);
    if (head[0] === food[0] && head[1] === food[1]) {
      score++; // ate food: snake grows, new food appears
      statusText.textContent = "Score: " + score;
      food = [randomInt(CELLS), randomInt(CELLS)];
    } else {
      snake.pop(); // did not eat: remove the tail so length stays same
    }
    draw();
  }

  startTimer(step, 120, true);
}

// Game 4: Number Guess (computer picks 1-100, you get Higher/Lower hints)
function startGuess(box) {
  const secret = 1 + randomInt(100);
  let tries = 0;

  const statusText = createElement(
    "p",
    "status",
    "Guess a number between 1 and 100",
  );
  const input = createElement("input");
  input.type = "number";
  const button = createElement("button", "btn", "Guess", () => {
    const guess = Number(input.value);
    if (!guess) return;
    tries++;
    if (guess === secret) {
      statusText.textContent = `Correct! Solved in ${tries} tries 🎉`;
      saveGameResult("Number Guess", tries, true);
    } else {
      const hint = guess < secret ? "Higher ⬆️" : "Lower ⬇️";
      statusText.textContent = `${hint} (try ${tries})`;
    }
    input.value = "";
  });
  box.append(statusText, input, button);
}

// Game 5: Rock Paper Scissors
function startRockPaperScissors(box) {
  const choices = ["✊", "✋", "✌️"]; // rock, paper, scissors
  let wins = 0;
  let losses = 0;

  const resultText = createElement("p", "status", "Choose one!");
  const scoreText = createElement("p", "status", "You 0 - 0 Computer");
  const buttons = createElement("div", "pad");

  choices.forEach((choice, yourIndex) => {
    buttons.append(
      createElement("button", "btn big", choice, () => {
        const computerIndex = randomInt(3);
        let result;
        if (yourIndex === computerIndex) {
          result = "Draw";
        } else if ((yourIndex - computerIndex + 3) % 3 === 1) {
          result = "You win!";
          wins++;
        } else {
          result = "You lose";
          losses++;
        }
        resultText.textContent = `${choice} vs ${choices[computerIndex]}: ${result}`;
        scoreText.textContent = `You ${wins} - ${losses} Computer`;
        saveGameResult("Rock Paper Scissors", result === "You win!" ? 1 : 0, result === "You win!");
      }),
    );
  });
  box.append(resultText, buttons, scoreText);
}

// Game 6: Whack-a-Mole (20 seconds, tap the mole)
function startWhackAMole(box) {
  let score = 0;
  let timeLeft = 20;
  let moleIndex = -1; // which hole has the mole right now

  const statusText = createElement("p", "status");
  const grid = createElement("div", "grid grid-3");
  box.append(statusText, grid);

  function updateStatus() {
    statusText.textContent = `Score: ${score} | Time: ${timeLeft}`;
  }

  const holes = [];
  for (let i = 0; i < 9; i++) {
    const hole = createElement("button", "cell", "", () => {
      if (timeLeft > 0 && i === moleIndex) {
        score++;
        moleIndex = -1;
        hole.textContent = "";
        updateStatus();
      }
    });
    holes.push(hole);
    grid.append(hole);
  }

  // Every 0.7 seconds the mole jumps to a new random hole
  startTimer(
    () => {
      if (timeLeft <= 0) return;
      holes.forEach((hole) => (hole.textContent = ""));
      moleIndex = randomInt(9);
      holes[moleIndex].textContent = "🐹";
    },
    700,
    true,
  );

  // Every second the clock goes down
  startTimer(
    () => {
      if (timeLeft <= 0) return;
      timeLeft--;
      updateStatus();
      if (timeLeft === 0) {
        holes.forEach((hole) => (hole.textContent = ""));
        statusText.textContent = "Time up! Score: " + score;
        saveGameResult("Whack-a-Mole", score, false);
      }
    },
    1000,
    true,
  );

  updateStatus();
}

// Game 7: Reaction Test (click as soon as the box turns green)
function startReactionTest(box) {
  const button = createElement("button", "big-button", "Click to start");
  box.append(button);

  let state = "idle"; // idle -> waiting -> ready -> idle ...
  let startTime = 0;
  let waitTimer;

  button.onclick = () => {
    if (state === "idle") {
      state = "waiting";
      button.textContent = "Wait for green...";
      button.style.background = "#dc2626";
      // Turns green after a random 1-4 second wait
      waitTimer = startTimer(
        () => {
          state = "ready";
          button.style.background = "#16a34a";
          button.textContent = "CLICK NOW!";
          startTime = Date.now();
        },
        1000 + randomInt(3000),
      );
    } else if (state === "waiting") {
      clearTimeout(waitTimer); // clicked too early
      state = "idle";
      button.style.background = "";
      button.textContent = "Too early! Click to try again";
    } else {
      state = "idle";
      button.style.background = "";
      const reactionMs = Date.now() - startTime;
      button.textContent = reactionMs + " ms ⚡ Try again?";
      saveGameResult("Reaction Test", reactionMs, false);
    }
  };
}

// Game 8: Simon Says (watch the pattern, then repeat it)
function startSimon(box) {
  const colors = ["#ef4444", "#3b82f6", "#22c55e", "#eab308"];
  const pattern = []; // grows by one colour every level
  let position = 0; // how many colours you have repeated correctly
  let busy = true; // true while the pattern is being shown

  const statusText = createElement("p", "status", "Watch the pattern");
  const grid = createElement("div", "grid grid-2");
  box.append(statusText, grid);

  const buttons = colors.map((color, index) => {
    const button = createElement("button", "cell", "", () => {
      if (busy) return;
      flash(index);
      if (pattern[position] !== index) {
        statusText.textContent = "Wrong! You reached level " + pattern.length;
        busy = true;
        saveGameResult("Simon Says", Math.max(0, pattern.length - 1), false);
        return;
      }
      position++;
      if (position === pattern.length) startTimer(nextLevel, 600);
    });
    button.style.background = color;
    button.style.opacity = 0.4;
    grid.append(button);
    return button;
  });

  // Light up one button for 0.3 seconds
  function flash(index) {
    buttons[index].style.opacity = 1;
    startTimer(() => (buttons[index].style.opacity = 0.4), 300);
  }

  function nextLevel() {
    busy = true;
    position = 0;
    pattern.push(randomInt(4));
    statusText.textContent = "Level " + pattern.length;

    // Show the whole pattern, one colour every 0.6 seconds
    pattern.forEach((colorIndex, i) => {
      startTimer(() => flash(colorIndex), 600 + i * 600);
    });
    // After that, it is your turn
    startTimer(
      () => {
        busy = false;
        statusText.textContent = "Your turn";
      },
      600 + pattern.length * 600,
    );
  }

  nextLevel();
}

// Game 9: Math Quiz (30 seconds, answer is checked while you type)
function startMathQuiz(box) {
  let score = 0;
  let timeLeft = 30;
  let a, b, operator;

  const statusText = createElement("p", "status");
  const question = createElement("h3", "question");
  const input = createElement("input");
  input.type = "number";
  box.append(statusText, question, input);

  function newQuestion() {
    a = 1 + randomInt(12);
    b = 1 + randomInt(12);
    operator = ["+", "-", "×"][randomInt(3)];
    question.textContent = `${a} ${operator} ${b} = ?`;
  }

  function correctAnswer() {
    if (operator === "+") return a + b;
    if (operator === "-") return a - b;
    return a * b;
  }

  function updateStatus() {
    statusText.textContent = `Score: ${score} | Time: ${timeLeft}`;
  }

  input.oninput = () => {
    if (
      timeLeft > 0 &&
      input.value !== "" &&
      Number(input.value) === correctAnswer()
    ) {
      score++;
      input.value = "";
      newQuestion();
      updateStatus();
    }
  };

  startTimer(
    () => {
      if (timeLeft <= 0) return;
      timeLeft--;
      updateStatus();
      if (timeLeft === 0) {
        question.textContent = "Time up! Score: " + score;
        input.disabled = true;
        saveGameResult("Math Quiz", score, false);
      }
    },
    1000,
    true,
  );

  newQuestion();
  updateStatus();
}

// Game 10: Click Speed (how many clicks in 10 seconds)
function startClickSpeed(box) {
  let clicks = 0;
  let timeLeft = 10;
  let started = false;

  const statusText = createElement(
    "p",
    "status",
    "Your first click starts the 10-second timer",
  );
  const button = createElement("button", "big-button", "0", () => {
    if (timeLeft <= 0) return;

    if (!started) {
      started = true; // first click starts the countdown
      startTimer(
        () => {
          if (timeLeft <= 0) return;
          timeLeft--;
          statusText.textContent = "Time: " + timeLeft;
          if (timeLeft === 0) {
            statusText.textContent = `Time up! ${clicks} clicks (${clicks / 10}/sec)`;
            saveGameResult("Click Speed", clicks, false);
          }
        },
        1000,
        true,
      );
    }
    clicks++;
    button.textContent = clicks;
  });
  box.append(statusText, button);
}

/* ---------- 3. GAME LIST, CARDS AND POP-UP ---------- */

// To add a new game: write its function above and add one row here
const games = [
  {
    name: "Tic Tac Toe",
    emoji: "❌",
    start: startTicTacToe,
    description: "Beat the computer",
    category: "Classic",
  },
  {
    name: "Memory Match",
    emoji: "🧠",
    start: startMemory,
    description: "Find all the pairs",
    category: "Brain",
  },
  {
    name: "Snake",
    emoji: "🐍",
    start: startSnake,
    description: "Play with arrow keys or buttons",
    category: "Arcade",
  },
  {
    name: "Number Guess",
    emoji: "🔢",
    start: startGuess,
    description: "Guess the number from 1 to 100",
    category: "Brain",
  },
  {
    name: "Rock Paper Scissors",
    emoji: "✌️",
    start: startRockPaperScissors,
    description: "Face off against the computer",
    category: "Classic",
  },
  {
    name: "Whack-a-Mole",
    emoji: "🐹",
    start: startWhackAMole,
    description: "Max score in 20 seconds",
    category: "Arcade",
  },
  {
    name: "Reaction Test",
    emoji: "⚡",
    start: startReactionTest,
    description: "How fast are your reflexes?",
    category: "Arcade",
  },
  {
    name: "Simon Says",
    emoji: "🎵",
    start: startSimon,
    description: "Remember the pattern",
    category: "Brain",
  },
  {
    name: "Math Quiz",
    emoji: "➗",
    start: startMathQuiz,
    description: "Solve as many as you can in 30 seconds",
    category: "Brain",
  },
  {
    name: "Click Speed",
    emoji: "👆",
    start: startClickSpeed,
    description: "How many clicks in 10 seconds?",
    category: "Arcade",
  },
];

const dialog = byId("dlg");
let currentGame = null;
let currentFilter = "All";

// Open the pop-up and start the chosen game inside it
function playGame(game) {
  stopEverything();
  currentGame = game;
  byId("ttl").textContent = game.emoji + " " + game.name;
  byId("desc").textContent = game.description;
  byId("root").innerHTML = "";
  game.start(byId("root"));
  if (!dialog.open) dialog.showModal();
}

// Draw the game cards (only the ones in the selected category)
function showGameCards() {
  const hub = byId("hub");
  hub.innerHTML = "";
  games
    .filter(
      (game) => currentFilter === "All" || game.category === currentFilter,
    )
    .forEach((game) => {
      const card = createElement("button", "game-card", "", () =>
        playGame(game),
      );
      card.append(
        createElement("span", "card-emoji", game.emoji),
        createElement("h3", "", game.name),
        createElement("p", "", game.description),
        createElement("small", "", game.category),
      );
      hub.append(card);
    });
}

// Category filter buttons: All, Classic, Brain, Arcade
const categories = ["All", ...new Set(games.map((game) => game.category))];
categories.forEach((category) => {
  const chip = createElement(
    "button",
    "chip" + (category === "All" ? " on" : ""),
    category,
    () => {
      currentFilter = category;
      document
        .querySelectorAll(".chip")
        .forEach((c) => c.classList.toggle("on", c === chip));
      showGameCards();
    },
  );
  byId("chips").append(chip);
});
showGameCards();

// Pop-up buttons: restart, close, click outside, Esc key
byId("rs").onclick = () => playGame(currentGame);
byId("cl").onclick = () => dialog.close();
dialog.addEventListener("close", stopEverything);
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

/* ---------- 4. MENU, THEME, ACTIVE LINK ---------- */

// Mobile menu (hamburger button)
const menu = byId("menu");
const burger = byId("burger");
burger.onclick = () => {
  const isOpen = menu.classList.toggle("open");
  burger.setAttribute("aria-expanded", isOpen);
};
const menuLinks = [...menu.querySelectorAll("a")];
menuLinks.forEach((link) => {
  link.onclick = () => {
    menu.classList.remove("open");
    burger.setAttribute("aria-expanded", false);
  };
});

// Highlight the nav link of the section that is on screen
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      menuLinks.forEach((link) => {
        link.classList.toggle(
          "on",
          link.getAttribute("href") === "#" + entry.target.id,
        );
      });
    });
  },
  { rootMargin: "-45% 0px -50% 0px" },
);
document
  .querySelectorAll("main section")
  .forEach((section) => observer.observe(section));

// Theme toggle: choice is saved in localStorage, first visit follows the device
const themeButton = byId("theme");
const root = document.documentElement;
let savedTheme = null;
try {
  savedTheme = localStorage.getItem("theme");
} catch (error) {}

function applyTheme(theme) {
  root.dataset.theme = theme;
  themeButton.textContent = theme === "dark" ? "☀️" : "🌙";
}
const deviceTheme = matchMedia("(prefers-color-scheme:light)").matches
  ? "light"
  : "dark";
applyTheme(savedTheme || deviceTheme);

themeButton.onclick = () => {
  const newTheme = root.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(newTheme);
  try {
    localStorage.setItem("theme", newTheme);
  } catch (error) {}
};
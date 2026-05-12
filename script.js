const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const bestScoreEl = document.getElementById("bestScore");
const activeLevelEl = document.getElementById("activeLevel");
const statusText = document.getElementById("statusText");
const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const resetBtn = document.getElementById("resetBtn");
const themeToggle = document.getElementById("themeToggle");
const themeIcon = document.getElementById("themeIcon");
const levelButtons = document.querySelectorAll(".level-btn");

const cellSize = 21;
const tileCount = canvas.width / cellSize;
const levels = {
  easy: { label: "Easy", speed: 150 },
  intermediate: { label: "Intermediate", speed: 105 },
  hard: { label: "Hard", speed: 70 }
};

let snake;
let food;
let direction;
let nextDirection;
let score;
let bestScore = Number(localStorage.getItem("snakeBestScore")) || 0;
let selectedLevel = "easy";
let gameTimer = null;
let isRunning = false;
let isPaused = false;

function applyTheme(theme) {
  const darkMode = theme === "dark";
  document.body.classList.toggle("dark", darkMode);
  themeIcon.textContent = darkMode ? "☀" : "☾";
  themeToggle.setAttribute("aria-label", darkMode ? "Switch to light mode" : "Switch to dark mode");
  localStorage.setItem("snakeTheme", theme);
  drawGame();
}

function setupGame() {
  snake = [
    { x: 9, y: 10 },
    { x: 8, y: 10 },
    { x: 7, y: 10 }
  ];
  direction = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };
  score = 0;
  scoreEl.textContent = score;
  bestScoreEl.textContent = bestScore;
  placeFood();
  drawGame();
}

function startGame() {
  if (isRunning && !isPaused) return;

  isRunning = true;
  isPaused = false;
  statusText.textContent = "Use arrow keys or WASD to move.";
  clearInterval(gameTimer);
  gameTimer = setInterval(gameLoop, levels[selectedLevel].speed);
}

function pauseGame() {
  if (!isRunning) return;

  isPaused = !isPaused;
  if (isPaused) {
    clearInterval(gameTimer);
    statusText.textContent = "Paused.";
  } else {
    statusText.textContent = "Use arrow keys or WASD to move.";
    gameTimer = setInterval(gameLoop, levels[selectedLevel].speed);
  }
}

function resetGame(message = "Choose a level and press Start.") {
  clearInterval(gameTimer);
  gameTimer = null;
  isRunning = false;
  isPaused = false;
  statusText.textContent = message;
  setupGame();
}

function gameLoop() {
  direction = nextDirection;
  const head = {
    x: snake[0].x + direction.x,
    y: snake[0].y + direction.y
  };

  if (hasCollision(head)) {
    endGame();
    return;
  }

  snake.unshift(head);

  if (head.x === food.x && head.y === food.y) {
    score += 10;
    scoreEl.textContent = score;
    updateBestScore();
    placeFood();
  } else {
    snake.pop();
  }

  drawGame();
}

function hasCollision(head) {
  const hitsWall = head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount;
  const hitsSelf = snake.some(segment => segment.x === head.x && segment.y === head.y);
  return hitsWall || hitsSelf;
}

function endGame() {
  clearInterval(gameTimer);
  gameTimer = null;
  isRunning = false;
  isPaused = false;
  statusText.textContent = `Game over. Final score: ${score}`;
  drawGame(true);
}

function updateBestScore() {
  if (score <= bestScore) return;
  bestScore = score;
  bestScoreEl.textContent = bestScore;
  localStorage.setItem("snakeBestScore", String(bestScore));
}

function placeFood() {
  do {
    food = {
      x: Math.floor(Math.random() * tileCount),
      y: Math.floor(Math.random() * tileCount)
    };
  } while (snake.some(segment => segment.x === food.x && segment.y === food.y));
}

function drawGame(showGameOver = false) {
  const styles = getComputedStyle(document.body);
  const boardColor = styles.getPropertyValue("--board").trim();
  const gridColor = styles.getPropertyValue("--grid").trim();
  const snakeColor = styles.getPropertyValue("--primary").trim();
  const snakeHeadColor = styles.getPropertyValue("--primary-dark").trim();
  const foodColor = styles.getPropertyValue("--accent").trim();
  const textColor = styles.getPropertyValue("--text").trim();

  ctx.fillStyle = boardColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  drawGrid(gridColor);

  ctx.fillStyle = foodColor;
  drawRoundedCell(food.x, food.y, 7);

  snake.forEach((segment, index) => {
    ctx.fillStyle = index === 0 ? snakeHeadColor : snakeColor;
    drawRoundedCell(segment.x, segment.y, 5);
  });

  if (showGameOver) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.48)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = textColor;
    ctx.font = "700 34px Arial";
    ctx.textAlign = "center";
    ctx.fillText("Game Over", canvas.width / 2, canvas.height / 2);
  }
}

function drawGrid(gridColor) {
  ctx.strokeStyle = gridColor;
  ctx.lineWidth = 1;
  for (let position = 0; position <= canvas.width; position += cellSize) {
    ctx.beginPath();
    ctx.moveTo(position, 0);
    ctx.lineTo(position, canvas.height);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, position);
    ctx.lineTo(canvas.width, position);
    ctx.stroke();
  }
}

function drawRoundedCell(x, y, radius) {
  const padding = 2;
  const left = x * cellSize + padding;
  const top = y * cellSize + padding;
  const size = cellSize - padding * 2;

  ctx.beginPath();
  ctx.roundRect(left, top, size, size, radius);
  ctx.fill();
}

function setDirection(newDirection) {
  const reversing = newDirection.x + direction.x === 0 && newDirection.y + direction.y === 0;
  if (!reversing) {
    nextDirection = newDirection;
  }
}

function setLevel(level) {
  selectedLevel = level;
  activeLevelEl.textContent = levels[level].label;

  levelButtons.forEach(button => {
    button.classList.toggle("active", button.dataset.level === level);
  });

  resetGame(`${levels[level].label} level selected. Press Start.`);
}

document.addEventListener("keydown", event => {
  const keyMap = {
    ArrowUp: { x: 0, y: -1 },
    w: { x: 0, y: -1 },
    W: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
    s: { x: 0, y: 1 },
    S: { x: 0, y: 1 },
    ArrowLeft: { x: -1, y: 0 },
    a: { x: -1, y: 0 },
    A: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
    d: { x: 1, y: 0 },
    D: { x: 1, y: 0 }
  };

  if (keyMap[event.key]) {
    event.preventDefault();
    setDirection(keyMap[event.key]);
  }
});

levelButtons.forEach(button => {
  button.addEventListener("click", () => setLevel(button.dataset.level));
});

startBtn.addEventListener("click", startGame);
pauseBtn.addEventListener("click", pauseGame);
resetBtn.addEventListener("click", () => resetGame());
themeToggle.addEventListener("click", () => {
  const nextTheme = document.body.classList.contains("dark") ? "light" : "dark";
  applyTheme(nextTheme);
});

setupGame();
applyTheme(localStorage.getItem("snakeTheme") || "light");

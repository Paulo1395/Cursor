const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

const SHAPES = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  O: [
    [1, 1],
    [1, 1],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
};

const COLORS = {
  I: "#36d7ff",
  O: "#ffe35b",
  T: "#cb73ff",
  S: "#6df4b0",
  Z: "#ff6b77",
  J: "#5d85ff",
  L: "#ffb561",
  ghost: "rgba(255, 255, 255, 0.18)",
  grid: "#1a2748",
};

const KICKS = [
  [0, 0],
  [-1, 0],
  [1, 0],
  [0, -1],
  [-2, 0],
  [2, 0],
];

const SCORE_LINES = [0, 100, 300, 500, 800];
const COMBO_BONUS = 50;
const LINES_PER_LEVEL = 10;

const SHIFT_MODES = ["TurboGravity", "SideDrift", "StickyLock"];

function createBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

function cloneMatrix(m) {
  return m.map((row) => [...row]);
}

function rotateCW(matrix) {
  const n = matrix.length;
  const out = Array.from({ length: n }, () => Array(n).fill(0));
  for (let y = 0; y < n; y += 1) {
    for (let x = 0; x < n; x += 1) {
      out[x][n - 1 - y] = matrix[y][x];
    }
  }
  return out;
}

function rotateCCW(matrix) {
  return rotateCW(rotateCW(rotateCW(matrix)));
}

function randomBag() {
  const bag = ["I", "O", "T", "S", "Z", "J", "L"];
  for (let i = bag.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

class TetrisEngine {
  constructor() {
    this.reset();
  }

  reset() {
    this.board = createBoard();
    this.queue = [];
    this.hold = null;
    this.usedHold = false;
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.combo = -1;
    this.gameOver = false;
    this.paused = false;
    this.mode = "Classic";
    this.shiftActive = null;
    this.shiftClock = 30;
    this.shiftDuration = 0;
    this.lockDelayMax = 30;
    this.lockDelay = 0;
    this.gravityCounter = 0;
    this.sideDriftCounter = 0;
    this.ensureQueue(7);
    this.spawn();
  }

  ensureQueue(min) {
    while (this.queue.length < min) {
      this.queue.push(...randomBag());
    }
  }

  createPiece(type) {
    const matrix = cloneMatrix(SHAPES[type]);
    return {
      type,
      matrix,
      x: Math.floor(COLS / 2) - Math.ceil(matrix[0].length / 2),
      y: -1,
    };
  }

  spawn() {
    this.ensureQueue(7);
    this.active = this.createPiece(this.queue.shift());
    this.usedHold = false;
    if (this.collides(this.active, 0, 0, this.active.matrix)) {
      this.gameOver = true;
    }
  }

  collides(piece, dx, dy, matrix) {
    for (let y = 0; y < matrix.length; y += 1) {
      for (let x = 0; x < matrix[y].length; x += 1) {
        if (!matrix[y][x]) continue;
        const nx = piece.x + dx + x;
        const ny = piece.y + dy + y;
        if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
        if (ny >= 0 && this.board[ny][nx]) return true;
      }
    }
    return false;
  }

  move(dx) {
    if (!this.collides(this.active, dx, 0, this.active.matrix)) {
      this.active.x += dx;
      return true;
    }
    return false;
  }

  rotate(direction) {
    const rotated =
      direction === "ccw"
        ? rotateCCW(this.active.matrix)
        : rotateCW(this.active.matrix);
    for (const [kx, ky] of KICKS) {
      if (!this.collides(this.active, kx, ky, rotated)) {
        this.active.matrix = rotated;
        this.active.x += kx;
        this.active.y += ky;
        return true;
      }
    }
    return false;
  }

  hardDrop() {
    let cells = 0;
    while (!this.collides(this.active, 0, 1, this.active.matrix)) {
      this.active.y += 1;
      cells += 1;
    }
    this.score += cells * 2;
    this.lock();
  }

  softDrop() {
    if (!this.collides(this.active, 0, 1, this.active.matrix)) {
      this.active.y += 1;
      this.score += 1;
      return true;
    }
    return false;
  }

  holdPiece() {
    if (this.usedHold) return;
    const currentType = this.active.type;
    if (this.hold) {
      this.active = this.createPiece(this.hold);
      this.hold = currentType;
    } else {
      this.hold = currentType;
      this.spawn();
    }
    this.usedHold = true;
  }

  lock() {
    const p = this.active;
    for (let y = 0; y < p.matrix.length; y += 1) {
      for (let x = 0; x < p.matrix[y].length; x += 1) {
        if (!p.matrix[y][x]) continue;
        const by = p.y + y;
        if (by < 0) {
          this.gameOver = true;
          return;
        }
        this.board[by][p.x + x] = p.type;
      }
    }
    const cleared = this.clearLines();
    if (cleared > 0) {
      this.combo += 1;
      this.score += SCORE_LINES[cleared] * this.level + this.combo * COMBO_BONUS;
      this.lines += cleared;
      this.level = Math.floor(this.lines / LINES_PER_LEVEL) + 1;
    } else {
      this.combo = -1;
    }
    this.spawn();
    this.lockDelay = 0;
  }

  clearLines() {
    let cleared = 0;
    for (let y = ROWS - 1; y >= 0; y -= 1) {
      if (this.board[y].every(Boolean)) {
        this.board.splice(y, 1);
        this.board.unshift(Array(COLS).fill(null));
        cleared += 1;
        y += 1;
      }
    }
    return cleared;
  }

  getGravityFrames() {
    const base = Math.max(4, 48 - (this.level - 1) * 3);
    if (this.shiftActive === "TurboGravity") return Math.max(1, Math.floor(base / 1.8));
    return base;
  }

  tickShiftTimers() {
    if (this.mode !== "Shift") return;
    this.shiftClock -= 1 / 60;
    if (this.shiftDuration > 0) {
      this.shiftDuration -= 1 / 60;
      if (this.shiftDuration <= 0) {
        this.shiftActive = null;
        this.shiftDuration = 0;
      }
    } else if (this.shiftClock <= 0) {
      this.shiftClock = 30;
      this.shiftDuration = 8;
      this.shiftActive = SHIFT_MODES[Math.floor(Math.random() * SHIFT_MODES.length)];
    }
  }

  step() {
    if (this.gameOver || this.paused) return;
    this.tickShiftTimers();

    if (this.shiftActive === "SideDrift") {
      this.sideDriftCounter += 1;
      if (this.sideDriftCounter >= 12) {
        this.sideDriftCounter = 0;
        const driftDir = Math.random() > 0.5 ? 1 : -1;
        this.move(driftDir);
      }
    }

    this.gravityCounter += 1;
    if (this.gravityCounter < this.getGravityFrames()) return;
    this.gravityCounter = 0;

    const canMoveDown = !this.collides(this.active, 0, 1, this.active.matrix);
    if (canMoveDown) {
      this.active.y += 1;
      this.lockDelay = 0;
    } else {
      const maxDelay =
        this.shiftActive === "StickyLock" ? Math.floor(this.lockDelayMax * 1.8) : this.lockDelayMax;
      this.lockDelay += 1;
      if (this.lockDelay >= maxDelay) this.lock();
    }
  }

  getGhostY() {
    const ghost = { ...this.active };
    while (!this.collides(ghost, 0, 1, ghost.matrix)) {
      ghost.y += 1;
    }
    return ghost.y;
  }
}

function drawCell(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x * BLOCK, y * BLOCK, BLOCK, BLOCK);
  ctx.strokeStyle = COLORS.grid;
  ctx.strokeRect(x * BLOCK, y * BLOCK, BLOCK, BLOCK);
}

function drawMini(ctx, pieceType, yOffset = 0) {
  ctx.clearRect(0, yOffset, ctx.canvas.width, 120);
  if (!pieceType) return;
  const matrix = SHAPES[pieceType];
  const size = 24;
  const sx = Math.floor((ctx.canvas.width - matrix[0].length * size) / 2);
  const sy = yOffset + Math.floor((120 - matrix.length * size) / 2);
  for (let y = 0; y < matrix.length; y += 1) {
    for (let x = 0; x < matrix[y].length; x += 1) {
      if (!matrix[y][x]) continue;
      ctx.fillStyle = COLORS[pieceType];
      ctx.fillRect(sx + x * size, sy + y * size, size, size);
      ctx.strokeStyle = COLORS.grid;
      ctx.strokeRect(sx + x * size, sy + y * size, size, size);
    }
  }
}

function runGame() {
  const boardCanvas = document.getElementById("board");
  if (!boardCanvas) return;

  const boardCtx = boardCanvas.getContext("2d");
  const holdCtx = document.getElementById("hold").getContext("2d");
  const nextCtx = document.getElementById("next").getContext("2d");

  const scoreEl = document.getElementById("score");
  const linesEl = document.getElementById("lines");
  const levelEl = document.getElementById("level");
  const modeEl = document.getElementById("mode");
  const shiftTimerEl = document.getElementById("shift-timer");
  const overlayEl = document.getElementById("overlay");
  const pauseBtn = document.getElementById("pause-btn");
  const restartBtn = document.getElementById("restart-btn");
  const modeBtn = document.getElementById("mode-btn");

  const engine = new TetrisEngine();

  function render() {
    boardCtx.clearRect(0, 0, boardCanvas.width, boardCanvas.height);

    for (let y = 0; y < ROWS; y += 1) {
      for (let x = 0; x < COLS; x += 1) {
        const cell = engine.board[y][x];
        if (cell) drawCell(boardCtx, x, y, COLORS[cell]);
        else {
          boardCtx.strokeStyle = COLORS.grid;
          boardCtx.strokeRect(x * BLOCK, y * BLOCK, BLOCK, BLOCK);
        }
      }
    }

    const ghostY = engine.getGhostY();
    for (let y = 0; y < engine.active.matrix.length; y += 1) {
      for (let x = 0; x < engine.active.matrix[y].length; x += 1) {
        if (!engine.active.matrix[y][x]) continue;
        const gy = ghostY + y;
        if (gy >= 0) drawCell(boardCtx, engine.active.x + x, gy, COLORS.ghost);
      }
    }

    for (let y = 0; y < engine.active.matrix.length; y += 1) {
      for (let x = 0; x < engine.active.matrix[y].length; x += 1) {
        if (!engine.active.matrix[y][x]) continue;
        const py = engine.active.y + y;
        if (py >= 0) drawCell(boardCtx, engine.active.x + x, py, COLORS[engine.active.type]);
      }
    }

    drawMini(holdCtx, engine.hold);
    for (let i = 0; i < 3; i += 1) drawMini(nextCtx, engine.queue[i], i * 120);

    scoreEl.textContent = String(engine.score);
    linesEl.textContent = String(engine.lines);
    levelEl.textContent = String(engine.level);
    modeEl.textContent = engine.shiftActive ? `Shift: ${engine.shiftActive}` : engine.mode;
    shiftTimerEl.textContent =
      engine.mode === "Shift"
        ? `${Math.max(0, engine.shiftDuration > 0 ? engine.shiftDuration : engine.shiftClock).toFixed(1)}s`
        : "--";

    if (engine.gameOver) {
      overlayEl.textContent = `Game Over\nScore ${engine.score}`;
      overlayEl.classList.remove("hidden");
    } else if (engine.paused) {
      overlayEl.textContent = "Paused";
      overlayEl.classList.remove("hidden");
    } else {
      overlayEl.classList.add("hidden");
    }
  }

  function gameLoop() {
    engine.step();
    render();
    requestAnimationFrame(gameLoop);
  }

  document.addEventListener("keydown", (e) => {
    if (engine.gameOver) return;
    if (e.key.toLowerCase() === "p") {
      engine.paused = !engine.paused;
      return;
    }
    if (engine.paused) return;
    switch (e.key) {
      case "ArrowLeft":
        engine.move(-1);
        break;
      case "ArrowRight":
        engine.move(1);
        break;
      case "ArrowDown":
        engine.softDrop();
        break;
      case "ArrowUp":
      case "x":
      case "X":
        engine.rotate("cw");
        break;
      case "z":
      case "Z":
        engine.rotate("ccw");
        break;
      case " ":
        e.preventDefault();
        engine.hardDrop();
        break;
      case "c":
      case "C":
        engine.holdPiece();
        break;
      default:
        break;
    }
  });

  pauseBtn.addEventListener("click", () => {
    engine.paused = !engine.paused;
  });

  restartBtn.addEventListener("click", () => {
    engine.reset();
  });

  modeBtn.addEventListener("click", () => {
    engine.mode = engine.mode === "Classic" ? "Shift" : "Classic";
    modeBtn.textContent = engine.mode === "Classic" ? "Switch to Shift" : "Switch to Classic";
    if (engine.mode === "Classic") {
      engine.shiftActive = null;
      engine.shiftDuration = 0;
      engine.shiftClock = 30;
    }
  });

  gameLoop();
}

if (typeof document !== "undefined") {
  runGame();
}

export { TetrisEngine, SHAPES, SCORE_LINES, COMBO_BONUS, LINES_PER_LEVEL };

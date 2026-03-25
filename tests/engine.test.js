import { TetrisEngine, SHAPES } from "../src/game.js";

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function test(name, fn) {
  try {
    fn();
    console.log(`PASS: ${name}`);
  } catch (err) {
    console.error(`FAIL: ${name}`);
    console.error(err.message);
    process.exitCode = 1;
  }
}

function fillAlmostFullLine(engine) {
  const y = engine.board.length - 1;
  for (let x = 0; x < engine.board[0].length - 1; x += 1) {
    engine.board[y][x] = "I";
  }
}

test("7-bag queue has all piece types after refill", () => {
  const engine = new TetrisEngine();
  engine.queue = [];
  engine.ensureQueue(7);
  const set = new Set(engine.queue.slice(0, 7));
  assert(set.size === 7, "Expected 7 unique tetrominoes in one bag.");
});

test("line clear updates lines and score", () => {
  const engine = new TetrisEngine();
  fillAlmostFullLine(engine);
  engine.active = {
    type: "O",
    matrix: SHAPES.O.map((row) => [...row]),
    x: 8,
    y: engine.board.length - 2,
  };
  engine.lock();
  assert(engine.lines >= 1, "Expected at least one line cleared.");
  assert(engine.score > 0, "Expected positive score after clear.");
});

test("rotation near wall uses kick and stays valid", () => {
  const engine = new TetrisEngine();
  engine.active = engine.createPiece("L");
  engine.active.x = 0;
  const ok = engine.rotate("cw");
  assert(ok, "Expected rotation to succeed near wall with kick.");
  assert(!engine.collides(engine.active, 0, 0, engine.active.matrix), "Rotated piece should not collide.");
});

test("shift mode activates within expected time window", () => {
  const engine = new TetrisEngine();
  engine.mode = "Shift";
  let activated = false;
  for (let i = 0; i < 60 * 35; i += 1) {
    engine.step();
    if (engine.shiftActive) {
      activated = true;
      break;
    }
  }
  assert(activated, "Expected at least one shift modifier to activate by 35 seconds.");
});

test("random simulation keeps board size stable", () => {
  const engine = new TetrisEngine();
  for (let i = 0; i < 25000 && !engine.gameOver; i += 1) {
    const roll = Math.random();
    if (roll < 0.1) engine.move(-1);
    else if (roll < 0.2) engine.move(1);
    else if (roll < 0.24) engine.rotate("cw");
    else if (roll < 0.28) engine.rotate("ccw");
    else if (roll < 0.32) engine.softDrop();
    else if (roll < 0.34) engine.holdPiece();
    else if (roll < 0.36) engine.hardDrop();
    engine.step();
  }
  assert(engine.board.length === 20, "Board row count must remain 20.");
  assert(engine.board.every((r) => r.length === 10), "Each row must remain width 10.");
});

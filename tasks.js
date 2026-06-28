// ============================================================
// TASK MINI-GAMES — fully playable task implementations
// ============================================================

import { TASK_TYPES } from './constants.js';

/** Create a task state object for the given task type */
export function createTaskState(task) {
  switch (task.type) {
    case TASK_TYPES.WIRING:      return createWiringState();
    case TASK_TYPES.CARD_SWIPE:  return createCardSwipeState();
    case TASK_TYPES.UPLOAD:      return createUploadState();
    case TASK_TYPES.FUEL:        return createFuelState();
    case TASK_TYPES.REACTOR:     return createReactorState();
    case TASK_TYPES.SIMON_SAYS:  return createSimonSaysState();
    case TASK_TYPES.GARBAGE:     return createGarbageState();
    case TASK_TYPES.ALIGN_ENGINE:return createAlignEngineState();
    case TASK_TYPES.DIVERT_POWER:return createDivertPowerState();
    case TASK_TYPES.CALIBRATE:   return createCalibrateState();
    case TASK_TYPES.SHIELDS:     return createShieldsState();
    default:                     return createUploadState();
  }
}

// ── WIRING ───────────────────────────────────────────────────
function createWiringState() {
  const colors = ['#ff4444', '#44aaff', '#ffcc00', '#44ff88'];
  const left = shuffle([0, 1, 2, 3]);
  const right = shuffle([0, 1, 2, 3]);
  return {
    type: TASK_TYPES.WIRING,
    label: 'Fix Wiring',
    description: 'Connect matching colored wires',
    colors,
    left,
    right,
    connections: {},      // { leftIdx: rightIdx }
    dragging: null,       // { leftIdx, x, y }
    complete: false,
  };
}

// ── CARD SWIPE ───────────────────────────────────────────────
function createCardSwipeState() {
  return {
    type: TASK_TYPES.CARD_SWIPE,
    label: 'Swipe Card',
    description: 'Swipe your ID card at the right speed',
    cardX: 20,
    slotX: 20,
    dragging: false,
    swipeSpeed: 0,
    maxSpeed: 3.5,
    minSpeed: 0.8,
    lastX: 0,
    successZone: { start: 60, end: 240 },
    progress: 0,
    result: null,
    attempts: 0,
    complete: false,
  };
}

// ── UPLOAD / DOWNLOAD ────────────────────────────────────────
function createUploadState() {
  return {
    type: TASK_TYPES.UPLOAD,
    label: 'Upload Data',
    description: 'Wait for data upload to complete',
    progress: 0,
    complete: false,
  };
}

// ── FUEL ENGINES ─────────────────────────────────────────────
function createFuelState() {
  return {
    type: TASK_TYPES.FUEL,
    label: 'Fuel Engines',
    description: 'Fill the tank by clicking the pump',
    level: 0,
    target: 100,
    filling: false,
    overflow: false,
    complete: false,
  };
}

// ── REACTOR STARTUP ──────────────────────────────────────────
function createReactorState() {
  const seq = Array.from({ length: 8 }, (_, i) => i % 4);
  shuffle(seq);
  return {
    type: TASK_TYPES.REACTOR,
    label: 'Reactor Startup',
    description: 'Press the buttons in the correct order',
    sequence: seq.slice(0, 6),
    userInput: [],
    flashIdx: -1,
    showingSequence: true,
    showTimer: 0,
    showStep: 0,
    buttons: [0, 1, 2, 3],
    complete: false,
    failed: false,
  };
}

// ── SIMON SAYS ───────────────────────────────────────────────
function createSimonSaysState() {
  const colors = ['#ff4444', '#44ff88', '#4488ff', '#ffcc00'];
  const seq = Array.from({ length: 5 }, () => Math.floor(Math.random() * 4));
  return {
    type: TASK_TYPES.SIMON_SAYS,
    label: 'Simon Says',
    description: 'Repeat the color sequence',
    colors,
    sequence: seq,
    userInput: [],
    flashIdx: -1,
    showingSequence: true,
    showTimer: 0,
    showStep: 0,
    complete: false,
    failed: false,
  };
}

// ── GARBAGE DISPOSAL ─────────────────────────────────────────
function createGarbageState() {
  return {
    type: TASK_TYPES.GARBAGE,
    label: 'Empty Garbage',
    description: 'Open the chute and push garbage out',
    chuteOpen: false,
    pushed: false,
    pushProgress: 0,
    pushHeld: false,
    complete: false,
  };
}

// ── ALIGN ENGINE OUTPUT ──────────────────────────────────────
function createAlignEngineState() {
  return {
    type: TASK_TYPES.ALIGN_ENGINE,
    label: 'Align Engine Output',
    description: 'Drag the arrow to align with the target',
    currentAngle: Math.random() * Math.PI * 2,
    targetAngle: Math.random() * Math.PI * 2,
    dragging: false,
    complete: false,
  };
}

// ── DIVERT POWER ─────────────────────────────────────────────
function createDivertPowerState() {
  const switches = Array.from({ length: 5 }, () => Math.random() < 0.5);
  const target   = Array.from({ length: 5 }, () => Math.random() < 0.5);
  return {
    type: TASK_TYPES.DIVERT_POWER,
    label: 'Divert Power',
    description: 'Flip switches to match the target pattern',
    switches,
    target,
    complete: false,
  };
}

// ── CALIBRATE DISTRIBUTOR ────────────────────────────────────
function createCalibrateState() {
  return {
    type: TASK_TYPES.CALIBRATE,
    label: 'Calibrate Distributor',
    description: 'Click the moving target as it passes through the zone',
    angle: 0,
    speed: 1.2 + Math.random() * 0.8,
    zoneStart: Math.PI * 0.3,
    zoneEnd: Math.PI * 0.7,
    attempts: 3,
    success: 0,
    needed: 3,
    complete: false,
  };
}

// ── PRIME SHIELDS ────────────────────────────────────────────
function createShieldsState() {
  const cells = 16;
  const active = new Set();
  while (active.size < 5) active.add(Math.floor(Math.random() * cells));
  return {
    type: TASK_TYPES.SHIELDS,
    label: 'Prime Shields',
    description: 'Activate all highlighted shield cells',
    cells,
    targets: [...active],
    activated: new Set(),
    complete: false,
  };
}

// ── Utility ──────────────────────────────────────────────────
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Update task state each frame (for tasks with animations) */
export function updateTaskState(ts, dt) {
  if (!ts || ts.complete) return;

  switch (ts.type) {
    case TASK_TYPES.UPLOAD:
      ts.progress = Math.min(1, ts.progress + dt * 0.3);
      if (ts.progress >= 1) ts.complete = true;
      break;

    case TASK_TYPES.REACTOR:
    case TASK_TYPES.SIMON_SAYS:
      if (ts.showingSequence) {
        ts.showTimer -= dt;
        if (ts.showTimer <= 0) {
          ts.flashIdx = -1;
          ts.showStep++;
          if (ts.showStep < ts.sequence.length) {
            ts.flashIdx = ts.sequence[ts.showStep];
            ts.showTimer = 0.6;
          } else {
            ts.showingSequence = false;
            ts.showStep = 0;
          }
        }
      }
      break;

    case TASK_TYPES.CALIBRATE:
      ts.angle = (ts.angle + ts.speed * dt) % (Math.PI * 2);
      break;

    case TASK_TYPES.CARD_SWIPE:
      if (ts.dragging) {
        // Speed calculated on mouse move
      }
      break;

    case TASK_TYPES.GARBAGE:
      if (ts.pushHeld && ts.chuteOpen) {
        ts.pushProgress = Math.min(1, ts.pushProgress + dt * 0.6);
        if (ts.pushProgress >= 1) {
          ts.pushed = true;
          ts.complete = true;
        }
      }
      break;
  }
}

/** Handle task-specific clicks */
export function handleTaskClick(ts, localX, localY, W, H) {
  if (!ts || ts.complete) return;

  switch (ts.type) {
    case TASK_TYPES.WIRING:
      handleWiringClick(ts, localX, localY, W, H);
      break;
    case TASK_TYPES.REACTOR:
    case TASK_TYPES.SIMON_SAYS:
      handleSequenceClick(ts, localX, localY, W, H);
      break;
    case TASK_TYPES.CALIBRATE:
      handleCalibrateClick(ts);
      break;
    case TASK_TYPES.SHIELDS:
      handleShieldsClick(ts, localX, localY, W, H);
      break;
    case TASK_TYPES.DIVERT_POWER:
      handleDivertClick(ts, localX, localY, W, H);
      break;
    case TASK_TYPES.GARBAGE:
      if (!ts.chuteOpen) ts.chuteOpen = true;
      break;
    case TASK_TYPES.ALIGN_ENGINE:
      ts.complete = Math.abs(ts.currentAngle - ts.targetAngle) < 0.2;
      break;
    case TASK_TYPES.FUEL:
      ts.filling = !ts.filling;
      break;
    default:
      break;
  }
}

function handleWiringClick(ts, lx, ly, W, H) {
  const startY = 60, spacing = 50;
  const leftX = 60, rightX = W - 60;
  const tolerance = 20;

  // Check left pins
  for (let i = 0; i < 4; i++) {
    const y = startY + i * spacing;
    if (Math.abs(lx - leftX) < tolerance && Math.abs(ly - y) < tolerance) {
      ts.dragging = { leftIdx: i, x: lx, y: ly };
      return;
    }
  }

  // Check right pins (complete connection)
  if (ts.dragging !== null) {
    for (let i = 0; i < 4; i++) {
      const y = startY + i * spacing;
      if (Math.abs(lx - rightX) < tolerance && Math.abs(ly - y) < tolerance) {
        ts.connections[ts.dragging.leftIdx] = i;
        ts.dragging = null;
        // Check if all correct (left[i].color matches right[i].color via index)
        let allDone = true;
        for (let j = 0; j < 4; j++) {
          if (ts.connections[j] !== j) { allDone = false; break; }
        }
        if (allDone) ts.complete = true;
        return;
      }
    }
    ts.dragging = null;
  }
}

function handleSequenceClick(ts, lx, ly, W, H) {
  if (ts.showingSequence) return;
  const btnW = 70, btnH = 70, gap = 20;
  const startX = (W - (btnW * 2 + gap)) / 2;
  const startY = H / 2 - btnH - gap / 2;

  for (let i = 0; i < 4; i++) {
    const col = i % 2, row = Math.floor(i / 2);
    const bx = startX + col * (btnW + gap);
    const by = startY + row * (btnH + gap);
    if (lx >= bx && lx <= bx + btnW && ly >= by && ly <= by + btnH) {
      ts.flashIdx = i;
      ts.userInput.push(i);
      const pos = ts.userInput.length - 1;
      if (ts.sequence[pos] !== i) {
        ts.failed = true;
        ts.userInput = [];
        ts.showingSequence = true;
        ts.showStep = 0;
        ts.showTimer = 0.4;
      } else if (ts.userInput.length === ts.sequence.length) {
        ts.complete = true;
      }
      return;
    }
  }
}

function handleCalibrateClick(ts) {
  const inZone = ts.angle >= ts.zoneStart && ts.angle <= ts.zoneEnd;
  if (inZone) {
    ts.success++;
    if (ts.success >= ts.needed) ts.complete = true;
  } else {
    if (ts.attempts > 0) ts.attempts--;
    ts.success = 0;
  }
}

function handleShieldsClick(ts, lx, ly, W, H) {
  const cols = 4, rows = 4;
  const cellW = (W - 40) / cols, cellH = (H - 100) / rows;
  const startX = 20, startY = 80;

  const col = Math.floor((lx - startX) / cellW);
  const row = Math.floor((ly - startY) / cellH);
  const idx = row * cols + col;
  if (idx >= 0 && idx < ts.cells && ts.targets.includes(idx)) {
    ts.activated.add(idx);
    if (ts.activated.size === ts.targets.length) ts.complete = true;
  }
}

function handleDivertClick(ts, lx, ly, W, H) {
  const sw = 40, sh = 70, gap = 20;
  const total = ts.switches.length;
  const startX = (W - (total * (sw + gap) - gap)) / 2;
  const startY = H / 2 - sh / 2;

  for (let i = 0; i < total; i++) {
    const sx = startX + i * (sw + gap);
    if (lx >= sx && lx <= sx + sw && ly >= startY && ly <= startY + sh) {
      ts.switches[i] = !ts.switches[i];
      const done = ts.switches.every((v, idx) => v === ts.target[idx]);
      if (done) ts.complete = true;
      return;
    }
  }
}

/** Handle card swipe mouse events */
export function handleCardSwipeMove(ts, dx, dt) {
  if (!ts || ts.type !== TASK_TYPES.CARD_SWIPE || !ts.dragging) return;
  ts.swipeSpeed = Math.abs(dx) / (dt * 100 + 0.001);
  ts.cardX = Math.max(20, Math.min(260, ts.cardX + dx));
  ts.progress = (ts.cardX - 20) / 240;
  if (ts.progress >= 1) {
    if (ts.swipeSpeed > ts.minSpeed && ts.swipeSpeed < ts.maxSpeed) {
      ts.result = 'success';
      ts.complete = true;
    } else {
      ts.result = 'fail';
      ts.cardX = 20;
      ts.progress = 0;
      ts.attempts++;
    }
    ts.dragging = false;
  }
}

/** Render task UI onto an off-screen canvas context */
export function renderTask(ctx, ts, W, H) {
  if (!ts) return;

  // Background
  ctx.fillStyle = '#0d1b2a';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#2a5a9a';
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, W - 4, H - 4);

  // Title
  ctx.fillStyle = '#7ec8ff';
  ctx.font = 'bold 14px "Orbitron", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(ts.label.toUpperCase(), W / 2, 10);

  ctx.fillStyle = '#aaa';
  ctx.font = '10px "Orbitron", monospace';
  ctx.fillText(ts.description, W / 2, 30);

  switch (ts.type) {
    case TASK_TYPES.WIRING:      renderWiring(ctx, ts, W, H); break;
    case TASK_TYPES.CARD_SWIPE:  renderCardSwipe(ctx, ts, W, H); break;
    case TASK_TYPES.UPLOAD:      renderUpload(ctx, ts, W, H); break;
    case TASK_TYPES.FUEL:        renderFuel(ctx, ts, W, H); break;
    case TASK_TYPES.REACTOR:
    case TASK_TYPES.SIMON_SAYS:  renderSequence(ctx, ts, W, H); break;
    case TASK_TYPES.GARBAGE:     renderGarbage(ctx, ts, W, H); break;
    case TASK_TYPES.ALIGN_ENGINE:renderAlignEngine(ctx, ts, W, H); break;
    case TASK_TYPES.DIVERT_POWER:renderDivertPower(ctx, ts, W, H); break;
    case TASK_TYPES.CALIBRATE:   renderCalibrate(ctx, ts, W, H); break;
    case TASK_TYPES.SHIELDS:     renderShields(ctx, ts, W, H); break;
    default: break;
  }

  if (ts.complete) {
    ctx.fillStyle = 'rgba(0,200,100,0.85)';
    ctx.fillRect(0, H / 2 - 30, W, 60);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 18px "Orbitron", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TASK COMPLETE!', W / 2, H / 2);
  }
}

function renderWiring(ctx, ts, W, H) {
  const startY = 60, spacing = 55, leftX = 60, rightX = W - 60;
  for (let i = 0; i < 4; i++) {
    const col = ts.colors[ts.left[i]];
    const y = startY + i * spacing;
    // Left pin
    ctx.beginPath();
    ctx.arc(leftX, y, 12, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Connected wire
    if (ts.connections[i] !== undefined) {
      const ry = startY + ts.connections[i] * spacing;
      ctx.beginPath();
      ctx.moveTo(leftX + 12, y);
      ctx.bezierCurveTo(W * 0.4, y, W * 0.6, ry, rightX - 12, ry);
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

  for (let i = 0; i < 4; i++) {
    const col = ts.colors[ts.right[i]];
    const y = startY + i * spacing;
    ctx.beginPath();
    ctx.arc(rightX, y, 12, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Dragging wire
  if (ts.dragging !== null) {
    const sy = startY + ts.dragging.leftIdx * spacing;
    ctx.beginPath();
    ctx.moveTo(leftX + 12, sy);
    ctx.lineTo(ts.dragging.x, ts.dragging.y);
    ctx.strokeStyle = ts.colors[ts.left[ts.dragging.leftIdx]];
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  ctx.fillStyle = '#aaa';
  ctx.font = '10px "Orbitron", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('Click a left pin, then a right pin', W / 2, H - 20);
}

function renderCardSwipe(ctx, ts, W, H) {
  const slotY = H / 2;
  const slotX = 20, slotW = 260, slotH = 40;

  // Slot
  ctx.fillStyle = '#1a3060';
  ctx.fillRect(slotX, slotY - slotH / 2, slotW, slotH);
  ctx.strokeStyle = '#4a8aff';
  ctx.lineWidth = 2;
  ctx.strokeRect(slotX, slotY - slotH / 2, slotW, slotH);

  // Speed zone indicator
  const zoneStart = 60, zoneEnd = 240;
  ctx.fillStyle = 'rgba(100,255,100,0.2)';
  ctx.fillRect(slotX + zoneStart, slotY - slotH / 2, zoneEnd - zoneStart, slotH);
  ctx.fillStyle = 'rgba(100,255,100,0.5)';
  ctx.font = '9px "Orbitron", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('SWIPE HERE', slotX + (zoneStart + zoneEnd) / 2, slotY - slotH / 2 - 8);

  // Card
  ctx.fillStyle = '#ffdc32';
  ctx.fillRect(slotX + ts.cardX - 15, slotY - slotH / 2 - 8, 30, slotH + 16);
  ctx.strokeStyle = '#cc8800';
  ctx.lineWidth = 1;
  ctx.strokeRect(slotX + ts.cardX - 15, slotY - slotH / 2 - 8, 30, slotH + 16);

  // Instructions
  ctx.fillStyle = ts.result === 'fail' ? '#ff4444' : '#aaa';
  ctx.font = '11px "Orbitron", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    ts.result === 'fail' ? 'Too fast or too slow! Try again.' : 'Click and drag the card right',
    W / 2, H - 20
  );

  // Speed meter
  ctx.fillStyle = '#333';
  ctx.fillRect(W / 2 - 60, slotY + slotH / 2 + 20, 120, 12);
  const speedPct = Math.min(1, ts.swipeSpeed / ts.maxSpeed);
  const speedCol = speedPct > 0.2 && speedPct < 0.85 ? '#44ff88' : '#ff4444';
  ctx.fillStyle = speedCol;
  ctx.fillRect(W / 2 - 60, slotY + slotH / 2 + 20, 120 * speedPct, 12);
  ctx.strokeStyle = '#888';
  ctx.strokeRect(W / 2 - 60, slotY + slotH / 2 + 20, 120, 12);
  ctx.fillStyle = '#aaa';
  ctx.font = '9px "Orbitron", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('Speed', W / 2, slotY + slotH / 2 + 45);
}

function renderUpload(ctx, ts, W, H) {
  const bx = 40, by = H / 2 - 20, bw = W - 80, bh = 40;
  ctx.fillStyle = '#1a3060';
  ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = '#4488ff';
  ctx.fillRect(bx, by, bw * ts.progress, bh);
  ctx.strokeStyle = '#4a8aff';
  ctx.lineWidth = 2;
  ctx.strokeRect(bx, by, bw, bh);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px "Orbitron", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${Math.floor(ts.progress * 100)}%`, W / 2, by + bh / 2);
  ctx.fillStyle = '#aaa';
  ctx.font = '10px "Orbitron", monospace';
  ctx.fillText('Uploading... please wait', W / 2, H - 20);
}

function renderFuel(ctx, ts, W, H) {
  const tankX = W / 2 - 30, tankY = 60, tankW = 60, tankH = H - 130;
  const fillH = tankH * (ts.level / ts.target);

  // Tank outline
  ctx.strokeStyle = '#4a8aff';
  ctx.lineWidth = 3;
  ctx.strokeRect(tankX, tankY, tankW, tankH);
  ctx.fillStyle = '#1a3060';
  ctx.fillRect(tankX + 2, tankY + 2, tankW - 4, tankH - 4);

  // Fuel
  const fy = tankY + tankH - fillH;
  const fuelGrad = ctx.createLinearGradient(tankX, fy, tankX + tankW, fy + fillH);
  fuelGrad.addColorStop(0, '#22ff88');
  fuelGrad.addColorStop(1, '#0055aa');
  ctx.fillStyle = fuelGrad;
  ctx.fillRect(tankX + 2, fy, tankW - 4, fillH);

  // Level indicator
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px "Orbitron", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${Math.floor(ts.level)}%`, tankX + tankW / 2, tankY + tankH / 2);

  // Button
  const btnX = W / 2 - 40, btnY = H - 60, btnW = 80, btnH = 32;
  ctx.fillStyle = ts.filling ? '#ff8800' : '#2266cc';
  ctx.fillRect(btnX, btnY, btnW, btnH);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px "Orbitron", monospace';
  ctx.fillText(ts.filling ? 'FILLING...' : 'PUMP', btnX + btnW / 2, btnY + btnH / 2);

  if (ts.filling) {
    ts.level = Math.min(ts.target, ts.level + 0.8);
    if (ts.level >= ts.target) { ts.complete = true; ts.filling = false; }
  }
}

function renderSequence(ctx, ts, W, H) {
  const colors = ['#ff4444', '#44ff88', '#4488ff', '#ffcc00'];
  const labels = ['A', 'B', 'C', 'D'];
  const btnW = 70, btnH = 70, gap = 20;
  const startX = (W - (btnW * 2 + gap)) / 2;
  const startY = H / 2 - btnH - gap / 2;

  for (let i = 0; i < 4; i++) {
    const col = i % 2, row = Math.floor(i / 2);
    const bx = startX + col * (btnW + gap);
    const by = startY + row * (btnH + gap);
    const isFlashing = ts.flashIdx === i;
    ctx.fillStyle = isFlashing ? '#ffffff' : colors[i];
    ctx.globalAlpha = isFlashing ? 1 : 0.7;
    ctx.fillRect(bx, by, btnW, btnH);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, btnW, btnH);
    ctx.fillStyle = '#000';
    ctx.font = 'bold 20px "Orbitron", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labels[i], bx + btnW / 2, by + btnH / 2);
  }

  ctx.fillStyle = ts.showingSequence ? '#ffcc00' : '#aaa';
  ctx.font = '10px "Orbitron", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    ts.showingSequence ? 'Watch the sequence...' : `Repeat: ${ts.userInput.length}/${ts.sequence.length}`,
    W / 2, H - 20
  );
  if (ts.failed) {
    ctx.fillStyle = '#ff4444';
    ctx.fillText('Wrong! Watch again.', W / 2, H - 35);
  }
}

function renderGarbage(ctx, ts, W, H) {
  // Chute
  ctx.fillStyle = '#334';
  ctx.fillRect(W / 2 - 40, 60, 80, H - 120);
  ctx.strokeStyle = '#4a6a9a';
  ctx.lineWidth = 2;
  ctx.strokeRect(W / 2 - 40, 60, 80, H - 120);

  if (ts.chuteOpen) {
    // Garbage
    ctx.fillStyle = '#8b4513';
    const py = 80 + (H - 200) * ts.pushProgress;
    ctx.fillRect(W / 2 - 28, py, 56, 40);
    ctx.fillStyle = '#666';
    ctx.fillRect(W / 2 - 20, py + 10, 12, 20);
    ctx.fillRect(W / 2 + 8, py + 5, 12, 25);

    ctx.fillStyle = '#aaa';
    ctx.font = '10px "Orbitron", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Hold SPACE or hold button to push!', W / 2, H - 20);
  } else {
    ctx.fillStyle = '#4a6a9a';
    ctx.fillRect(W / 2 - 50, H / 2 - 20, 100, 40);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px "Orbitron", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OPEN CHUTE', W / 2, H / 2);
  }
}

function renderAlignEngine(ctx, ts, W, H) {
  const cx = W / 2, cy = H / 2, r = 80;

  // Outer ring
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = '#2a5a9a';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Target zone
  ctx.beginPath();
  ctx.arc(cx, cy, r, ts.targetAngle - 0.15, ts.targetAngle + 0.15);
  ctx.strokeStyle = '#44ff88';
  ctx.lineWidth = 8;
  ctx.stroke();

  // Current arrow
  const ax = cx + Math.cos(ts.currentAngle) * r;
  const ay = cy + Math.sin(ts.currentAngle) * r;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(ax, ay);
  ctx.strokeStyle = '#ffdc32';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(ax, ay, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#ffdc32';
  ctx.fill();

  ctx.fillStyle = '#aaa';
  ctx.font = '10px "Orbitron", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('Drag the arrow to the green zone', W / 2, H - 20);
}

function renderDivertPower(ctx, ts, W, H) {
  const sw = 36, sh = 70, gap = 16;
  const total = ts.switches.length;
  const startX = (W - (total * (sw + gap) - gap)) / 2;
  const switchY = H / 2;
  const targetY = switchY - 120;

  ctx.fillStyle = '#888';
  ctx.font = '10px "Orbitron", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('TARGET', W / 2, targetY - 20);
  ctx.fillText('CURRENT', W / 2, switchY - 55);

  for (let i = 0; i < total; i++) {
    const sx = startX + i * (sw + gap);

    // Target indicator
    ctx.fillStyle = ts.target[i] ? '#44ff88' : '#222';
    ctx.fillRect(sx, targetY - 10, sw, 20);
    ctx.strokeStyle = '#aaa';
    ctx.lineWidth = 1;
    ctx.strokeRect(sx, targetY - 10, sw, 20);

    // Switch body
    ctx.fillStyle = '#334';
    ctx.fillRect(sx, switchY - sh / 2, sw, sh);
    ctx.strokeStyle = '#4a6aaa';
    ctx.lineWidth = 2;
    ctx.strokeRect(sx, switchY - sh / 2, sw, sh);

    // Switch lever
    const leverY = ts.switches[i] ? switchY - sh / 4 : switchY + sh / 4 - 8;
    ctx.fillStyle = ts.switches[i] ? '#44ff88' : '#ff4444';
    ctx.fillRect(sx + 6, leverY, sw - 12, 20);

    // Match indicator
    if (ts.switches[i] === ts.target[i]) {
      ctx.fillStyle = 'rgba(100,255,100,0.2)';
      ctx.fillRect(sx, switchY - sh / 2, sw, sh);
    }
  }

  ctx.fillStyle = '#aaa';
  ctx.font = '10px "Orbitron", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('Click switches to match target pattern', W / 2, H - 20);
}

function renderCalibrate(ctx, ts, W, H) {
  const cx = W / 2, cy = H / 2, r = 90;

  // Outer ring
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = '#2a5a9a';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Target zone (green arc)
  ctx.beginPath();
  ctx.arc(cx, cy, r, ts.zoneStart, ts.zoneEnd);
  ctx.strokeStyle = '#44ff88';
  ctx.lineWidth = 12;
  ctx.stroke();

  // Rotating needle
  const nx = cx + Math.cos(ts.angle) * r;
  const ny = cy + Math.sin(ts.angle) * r;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(nx, ny);
  ctx.strokeStyle = '#ffdc32';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(nx, ny, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#ffdc32';
  ctx.fill();

  // Hit counter
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px "Orbitron", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${ts.success}/${ts.needed}`, cx, cy);

  ctx.fillStyle = '#aaa';
  ctx.font = '10px "Orbitron", monospace';
  ctx.fillText('Click when needle is in GREEN zone', W / 2, H - 20);
}

function renderShields(ctx, ts, W, H) {
  const cols = 4, rows = 4;
  const cellW = (W - 40) / cols;
  const cellH = (H - 100) / rows;
  const startX = 20, startY = 80;

  for (let i = 0; i < ts.cells; i++) {
    const col = i % cols, row = Math.floor(i / cols);
    const cx = startX + col * cellW;
    const cy = startY + row * cellH;
    const isTarget = ts.targets.includes(i);
    const isActivated = ts.activated.has(i);

    ctx.fillStyle = isActivated ? '#44ff88' : isTarget ? '#ffcc00' : '#1a3060';
    ctx.fillRect(cx + 2, cy + 2, cellW - 4, cellH - 4);
    ctx.strokeStyle = isActivated ? '#00cc44' : '#2a5a9a';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx + 2, cy + 2, cellW - 4, cellH - 4);

    if (isTarget && !isActivated) {
      const pulse = 0.5 + 0.5 * Math.sin(Date.now() / 300 + i);
      ctx.strokeStyle = `rgba(255,200,0,${pulse})`;
      ctx.lineWidth = 3;
      ctx.strokeRect(cx + 4, cy + 4, cellW - 8, cellH - 8);
    }
  }

  ctx.fillStyle = '#aaa';
  ctx.font = '10px "Orbitron", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('Activate all highlighted panels', W / 2, H - 20);
}

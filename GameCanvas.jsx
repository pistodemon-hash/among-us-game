// ============================================================
// GAME CANVAS — main game loop, input handling, HUD buttons
// ============================================================

import { useRef, useEffect, useCallback, useState } from 'react';
import { render, drawMinimap } from '../game/renderer.js';
import { updateAI, countCompletedTasks } from '../game/ai.js';
import { updateMeeting, startMeeting } from '../game/meeting.js';
import { checkWinConditions } from '../game/gameState.js';
import { isWalkable } from '../game/maps.js';
import { PLAYER_ROLES, KILL_DISTANCE } from '../game/constants.js';
import { createTaskState } from '../game/tasks.js';
import { Audio } from '../game/audio.js';
import { TaskOverlay } from './TaskOverlay.jsx';

export function GameCanvas({ gs, onMeeting, onWin, onUpdate }) {
  const canvasRef = useRef(null);
  const minimapRef = useRef(null);
  const gsRef = useRef(gs);
  const keysRef = useRef({});
  const rafRef = useRef(null);
  const lastTimeRef = useRef(null);
  const stepTimerRef = useRef(0);

  const [activeTask, setActiveTask] = useState(null);
  const [taskState, setTaskState] = useState(null);
  const [killable, setKillable] = useState(null);
  const [nearBody, setNearBody] = useState(null);
  const [nearEmergency, setNearEmergency] = useState(false);
  const [nearTask, setNearTask] = useState(null);
  const [sabotageMenu, setSabotageMenu] = useState(false);

  gsRef.current = gs;

  // ── Input ─────────────────────────────────────────────────
  useEffect(() => {
    const down = (e) => {
      keysRef.current[e.key.toLowerCase()] = true;
      if (e.key === 'e' || e.key === 'E') {
        tryInteract();
      }
      if (e.key === 'r' || e.key === 'R') {
        tryReport();
      }
      if (e.key === 'k' || e.key === 'K') {
        tryKill();
      }
    };
    const up = (e) => { keysRef.current[e.key.toLowerCase()] = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  const tryInteract = useCallback(() => {
    const g = gsRef.current;
    const hp = g.humanPlayer;
    if (!hp.isAlive) return;

    // Emergency button
    if (nearEmergency) {
      const used = g.emergencyUsed[hp.id] || 0;
      if (used < g.settings.emergencyMeetings) {
        g.emergencyUsed[hp.id] = used + 1;
        Audio.emergency();
        startMeeting(g, hp, null);
        onMeeting();
        return;
      }
    }

    // Task
    if (nearTask) {
      openTask(nearTask);
    }
  }, [nearEmergency, nearTask, onMeeting]);

  const tryReport = useCallback(() => {
    const g = gsRef.current;
    if (!g.humanPlayer.isAlive) return;
    if (nearBody) {
      Audio.report();
      startMeeting(g, g.humanPlayer, nearBody);
      g.bodies = g.bodies.filter(b => b.id !== nearBody.id);
      onMeeting();
    }
  }, [nearBody, onMeeting]);

  const tryKill = useCallback(() => {
    const g = gsRef.current;
    const hp = g.humanPlayer;
    if (!hp.isAlive || hp.role !== PLAYER_ROLES.IMPOSTOR) return;
    if (hp.killCooldown > 0) return;
    if (!killable) return;

    const target = g.players.find(p => p.id === killable);
    if (!target || !target.isAlive) return;

    target.isAlive = false;
    target.isDead = true;
    target.killedBy = hp.id;
    g.bodies = g.bodies || [];
    g.bodies.push({ id: target.id, x: target.x, y: target.y });
    hp.killCooldown = g.settings.killCooldown;
    Audio.kill();
    onUpdate();
  }, [killable, onUpdate]);

  const openTask = useCallback((task) => {
    if (gsRef.current.humanPlayer.completedTasks.includes(task.id)) return;
    const ts = createTaskState(task);
    setActiveTask(task);
    setTaskState(ts);
  }, []);

  const handleTaskComplete = useCallback(() => {
    const g = gsRef.current;
    const hp = g.humanPlayer;
    if (activeTask) {
      if (!hp.completedTasks.includes(activeTask.id)) {
        hp.completedTasks.push(activeTask.id);
        g.taskProgress = countCompletedTasks(g);
      }
    }
    setActiveTask(null);
    setTaskState(null);
    onUpdate();
  }, [activeTask, onUpdate]);

  // ── Game Loop ─────────────────────────────────────────────
  const loop = useCallback((timestamp) => {
    if (!lastTimeRef.current) lastTimeRef.current = timestamp;
    const dt = Math.min((timestamp - lastTimeRef.current) / 1000, 0.05);
    lastTimeRef.current = timestamp;

    const g = gsRef.current;
    if (!g) return;

    if (g.phase === 'meeting') {
      updateMeeting(g, dt);
      if (g.meetingPhase === 'result') {
        g.meetingEndTimer = (g.meetingEndTimer || 3) - dt;
        if (g.meetingEndTimer <= 0) {
          g.phase = 'playing';
          g.bodies = [];
          g.activeSabotage = null;
          onUpdate();
        }
      }
      rafRef.current = requestAnimationFrame(loop);
      return;
    }

    g.elapsed = (g.elapsed || 0) + dt;

    // Handle pending report from AI
    if (g.pendingReport) {
      const { reporter, body } = g.pendingReport;
      g.pendingReport = null;
      Audio.report();
      startMeeting(g, reporter, body);
      g.bodies = g.bodies.filter(b => b.id !== body?.id);
      onMeeting();
      rafRef.current = requestAnimationFrame(loop);
      return;
    }

    // Move human player
    if (g.humanPlayer.isAlive && !activeTask) {
      moveHuman(g, keysRef.current, dt);
    }

    // Update AI
    for (const p of g.players) {
      if (p.isAI && p.isAlive) {
        updateAI(p, g, g.navGrid, g.mapDef, dt);
      }
    }

    // Sabotage timer
    if (g.activeSabotage) {
      const sab = g.activeSabotage;
      if (sab.type === 'reactor' || sab.type === 'oxygen') {
        g.sabotageCriticalTimer = (g.sabotageCriticalTimer || 45) - dt;
      }
    } else {
      g.sabotageCriticalTimer = 45;
    }

    // Kill cooldown
    if (g.humanPlayer.killCooldown > 0) {
      g.humanPlayer.killCooldown -= dt;
    }

    // Footstep sound
    stepTimerRef.current -= dt;
    if (stepTimerRef.current <= 0 && isMoving(keysRef.current) && g.humanPlayer.isAlive) {
      Audio.step();
      stepTimerRef.current = 0.22;
    }

    // Proximity checks
    updateProximity(g, setKillable, setNearBody, setNearEmergency, setNearTask);

    // Win check
    const result = checkWinConditions(g);
    if (result) {
      g.winner = result.winner;
      if (result.winner === 'crewmates') Audio.win();
      else Audio.lose();
      onWin();
      return;
    }

    // Render
    const canvas = canvasRef.current;
    const mCanvas = minimapRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      render(ctx, canvas, g);
    }
    if (mCanvas) {
      const mCtx = mCanvas.getContext('2d');
      mCtx.clearRect(0, 0, mCanvas.width, mCanvas.height);
      drawMinimap(mCtx, mCanvas, g);
    }

    rafRef.current = requestAnimationFrame(loop);
  }, [activeTask, onMeeting, onWin, onUpdate]);

  useEffect(() => {
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [loop]);

  // Resize canvas
  useEffect(() => {
    const resize = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.width = Math.min(window.innerWidth, 900);
        canvas.height = Math.min(window.innerHeight - 80, 620);
      }
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  const hp = gs.humanPlayer;
  const isImpostor = hp.role === PLAYER_ROLES.IMPOSTOR;

  return (
    <div className="game-wrap">
      {/* Main canvas */}
      <canvas ref={canvasRef} className="game-canvas" />

      {/* Minimap */}
      <canvas
        ref={minimapRef}
        width={160}
        height={120}
        className="minimap-canvas"
      />

      {/* Action buttons */}
      <div className="action-bar">
        {/* Report button */}
        {nearBody && hp.isAlive && (
          <button className="action-btn report-action" onClick={tryReport}>
            REPORT
          </button>
        )}

        {/* Emergency button */}
        {nearEmergency && hp.isAlive && (
          <button className="action-btn emergency-action" onClick={tryInteract}>
            EMERGENCY
          </button>
        )}

        {/* Task button */}
        {nearTask && hp.isAlive && !hp.completedTasks.includes(nearTask.id) && (
          <button className="action-btn task-action" onClick={tryInteract}>
            {nearTask.label}
          </button>
        )}

        {/* Kill button (impostor) */}
        {isImpostor && hp.isAlive && (
          <button
            className={`action-btn kill-action ${killable ? 'ready' : 'disabled'}`}
            onClick={tryKill}
            disabled={!killable || hp.killCooldown > 0}
          >
            {hp.killCooldown > 0 ? `KILL ${Math.ceil(hp.killCooldown)}s` : 'KILL'}
          </button>
        )}

        {/* Sabotage menu (impostor) */}
        {isImpostor && hp.isAlive && (
          <button
            className="action-btn sabotage-action"
            onClick={() => { Audio.click(); setSabotageMenu(v => !v); }}
          >
            SABOTAGE
          </button>
        )}
      </div>

      {/* Sabotage menu popup */}
      {sabotageMenu && (
        <div className="sabotage-menu">
          {['reactor', 'oxygen', 'lights', 'communications', 'doors'].map(type => (
            <button
              key={type}
              className="sabotage-item"
              disabled={!!gs.activeSabotage}
              onClick={() => {
                if (!gs.activeSabotage) {
                  gs.activeSabotage = {
                    type,
                    timer: type === 'reactor' || type === 'oxygen' ? 45 : 20,
                    beingFixed: null,
                  };
                  gs.sabotageCriticalTimer = 45;
                  Audio.sabotage();
                }
                setSabotageMenu(false);
                onUpdate();
              }}
            >
              {type.toUpperCase()}
            </button>
          ))}
          <button className="sabotage-item cancel" onClick={() => setSabotageMenu(false)}>
            CANCEL
          </button>
        </div>
      )}

      {/* Controls hint */}
      <div className="controls-hint">
        WASD/Arrows: Move &nbsp;|&nbsp; E: Interact &nbsp;|&nbsp;
        R: Report {isImpostor ? '| K: Kill' : ''}
      </div>

      {/* Task overlay */}
      {taskState && (
        <TaskOverlay
          taskState={taskState}
          onComplete={handleTaskComplete}
          onClose={() => { setActiveTask(null); setTaskState(null); }}
        />
      )}
    </div>
  );
}

// ── Move human player ─────────────────────────────────────
function moveHuman(g, keys, dt) {
  const hp = g.humanPlayer;
  const spd = hp.speed * 60 * dt;
  let dx = 0, dy = 0;

  if (keys['w'] || keys['arrowup'])    dy -= spd;
  if (keys['s'] || keys['arrowdown'])  dy += spd;
  if (keys['a'] || keys['arrowleft'])  dx -= spd;
  if (keys['d'] || keys['arrowright']) dx += spd;

  if (dx !== 0 && dy !== 0) {
    dx *= 0.707;
    dy *= 0.707;
  }

  const nx = hp.x + dx;
  const ny = hp.y + dy;

  if (isWalkable(g.mapDef, nx, hp.y)) hp.x = nx;
  if (isWalkable(g.mapDef, hp.x, ny)) hp.y = ny;

  if (Math.abs(dx) > Math.abs(dy)) {
    hp.facing = dx > 0 ? 'right' : 'left';
  }
}

function isMoving(keys) {
  return keys['w'] || keys['s'] || keys['a'] || keys['d'] ||
         keys['arrowup'] || keys['arrowdown'] || keys['arrowleft'] || keys['arrowright'];
}

// ── Proximity checks ───────────────────────────────────────
function updateProximity(g, setKillable, setNearBody, setNearEmergency, setNearTask) {
  const hp = g.humanPlayer;
  const INTERACT_DIST = 55;

  // Kill target
  let closestKill = null;
  let closestKillDist = KILL_DISTANCE + 20;
  if (hp.role === PLAYER_ROLES.IMPOSTOR && hp.killCooldown <= 0) {
    for (const p of g.players) {
      if (!p.isAlive || p.id === hp.id || p.role === PLAYER_ROLES.IMPOSTOR) continue;
      const dx = p.x - hp.x;
      const dy = p.y - hp.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < closestKillDist) { closestKillDist = dist; closestKill = p.id; }
    }
  }
  setKillable(closestKill);

  // Nearby body
  let nearestBody = null;
  for (const body of (g.bodies || [])) {
    const dx = body.x - hp.x;
    const dy = body.y - hp.y;
    if (Math.sqrt(dx * dx + dy * dy) < INTERACT_DIST + 20) { nearestBody = body; break; }
  }
  setNearBody(nearestBody);

  // Emergency button
  const eb = g.mapDef.emergencyButton;
  const edx = eb.x - hp.x;
  const edy = eb.y - hp.y;
  setNearEmergency(Math.sqrt(edx * edx + edy * edy) < INTERACT_DIST);

  // Task
  let nearestTask = null;
  if (hp.role === PLAYER_ROLES.CREWMATE) {
    for (const task of g.mapDef.tasks) {
      if (!hp.assignedTasks.includes(task.id)) continue;
      const dx = task.x - hp.x;
      const dy = task.y - hp.y;
      if (Math.sqrt(dx * dx + dy * dy) < INTERACT_DIST) { nearestTask = task; break; }
    }
  }
  setNearTask(nearestTask);
}

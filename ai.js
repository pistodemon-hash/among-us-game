// ============================================================
// AI SYSTEM — Personalities, behaviours, decision-making
// ============================================================

import { PLAYER_ROLES, AI_PERSONALITIES, KILL_DISTANCE } from './constants.js';
import { getRoomAt } from './maps.js';
import { findPath, snapToWalkable } from './pathfinding.js';

// ── Personality configs ──────────────────────────────────────
const PERSONALITY_CONFIG = {
  Honest:        { bluffChance: 0.02, voteAccuracy: 0.85, reportChance: 0.95, taskFocus: 0.9,  killHesitance: 0.6 },
  Liar:          { bluffChance: 0.80, voteAccuracy: 0.55, reportChance: 0.70, taskFocus: 0.5,  killHesitance: 0.2 },
  Aggressive:    { bluffChance: 0.35, voteAccuracy: 0.60, reportChance: 0.85, taskFocus: 0.6,  killHesitance: 0.1 },
  Quiet:         { bluffChance: 0.15, voteAccuracy: 0.70, reportChance: 0.75, taskFocus: 0.95, killHesitance: 0.5 },
  Detective:     { bluffChance: 0.05, voteAccuracy: 0.92, reportChance: 0.99, taskFocus: 0.7,  killHesitance: 0.7 },
  Random:        { bluffChance: 0.50, voteAccuracy: 0.40, reportChance: 0.50, taskFocus: 0.5,  killHesitance: 0.5 },
  Nervous:       { bluffChance: 0.20, voteAccuracy: 0.50, reportChance: 0.99, taskFocus: 0.8,  killHesitance: 0.8 },
  Overconfident: { bluffChance: 0.55, voteAccuracy: 0.65, reportChance: 0.80, taskFocus: 0.4,  killHesitance: 0.05 },
};

// ── AI State machine states ──────────────────────────────────
export const AI_STATES = {
  IDLE:         'idle',
  MOVING:       'moving',
  DOING_TASK:   'doing_task',
  SABOTAGING:   'sabotaging',
  CHASING:      'chasing',
  KILLING:      'killing',
  VENTING:      'venting',
  REPORTING:    'reporting',
  WANDERING:    'wandering',
};

// ── Build an AI player object ────────────────────────────────
export function createAI(id, name, color, colorIndex, personality, role, mapDef, taskIds) {
  const cfg = PERSONALITY_CONFIG[personality] || PERSONALITY_CONFIG.Honest;
  const spawnIdx = id % mapDef.spawnPoints.length;
  const spawn = mapDef.spawnPoints[spawnIdx];

  return {
    id,
    name,
    color,
    colorIndex,
    personality,
    role,
    isAI: true,
    isAlive: true,
    isDead: false,
    x: spawn.x,
    y: spawn.y,
    speed: 1.8 + Math.random() * 0.5,
    cfg,

    // Navigation
    path: [],
    pathTarget: null,
    currentRoom: null,
    lastRoom: null,
    state: AI_STATES.WANDERING,
    stateTimer: 0,
    taskTimer: 0,
    wanderTimer: 0,
    wanderTarget: null,

    // Game logic
    assignedTasks: [...taskIds],
    completedTasks: [],
    killedBy: null,
    reportedBody: null,
    killCooldown: 0,
    ventCooldown: 0,
    sabotageCD: 0,

    // Memory system
    memory: {
      witnessedEvents: [],   // { type, involvedIds, location, time }
      bodyLocations: [],     // { bodyId, x, y, time }
      suspicions: {},        // { playerId: 0-100 }
      alibisByPlayer: {},    // { playerId: [roomId] }
      lastSeenWith: {},      // { playerId: { partnerId, time, room } }
    },

    // Meeting / discussion state
    accusationTarget: null,
    voteTarget: null,
    dialogueLines: [],

    // Visual / cosmetics
    hat: 'None',
    skin: 'None',
    pet: 'None',
    animFrame: 0,
    facing: 'right',
  };
}

// ── Update AI each tick ──────────────────────────────────────
export function updateAI(ai, gameState, navGrid, mapDef, dt) {
  if (!ai.isAlive) return;

  // Tick cooldowns
  if (ai.killCooldown > 0) ai.killCooldown -= dt;
  if (ai.ventCooldown > 0) ai.ventCooldown -= dt;
  if (ai.sabotageCD > 0)   ai.sabotageCD -= dt;
  ai.stateTimer += dt;

  // Update current room memory
  const room = getRoomAt(mapDef, ai.x, ai.y);
  if (room && room.id !== ai.currentRoom) {
    ai.lastRoom = ai.currentRoom;
    ai.currentRoom = room.id;
  }

  // Observe nearby players
  observeNearbyPlayers(ai, gameState, mapDef);

  if (ai.role === PLAYER_ROLES.IMPOSTOR) {
    updateImpostorAI(ai, gameState, navGrid, mapDef, dt);
  } else {
    updateCrewmateAI(ai, gameState, navGrid, mapDef, dt);
  }

  // Move along path
  followPath(ai, navGrid, mapDef, dt);
}

// ── Observe and build memory ─────────────────────────────────
function observeNearbyPlayers(ai, gameState, mapDef) {
  const VISION = 220;
  const time = gameState.elapsed;

  for (const other of gameState.players) {
    if (other.id === ai.id) continue;
    const dx = other.x - ai.x;
    const dy = other.y - ai.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > VISION) continue;

    // Remember who we see and where
    ai.memory.lastSeenWith[other.id] = {
      partnerId: other.id,
      time,
      room: ai.currentRoom,
      x: other.x,
      y: other.y,
    };

    // Build alibi record
    if (!ai.memory.alibisByPlayer[other.id]) {
      ai.memory.alibisByPlayer[other.id] = [];
    }
    if (ai.currentRoom) {
      const last = ai.memory.alibisByPlayer[other.id];
      if (!last.length || last[last.length - 1] !== ai.currentRoom) {
        last.push(ai.currentRoom);
        if (last.length > 5) last.shift();
      }
    }

    // If other player is dead, record body
    if (!other.isAlive && !other.isDead) {
      const alreadyKnows = ai.memory.bodyLocations.some(b => b.bodyId === other.id);
      if (!alreadyKnows) {
        ai.memory.bodyLocations.push({ bodyId: other.id, x: other.x, y: other.y, time });
      }
    }

    // Impostor suspicion: if we see someone near a dead body, raise suspicion
    if (other.isAlive && gameState.bodies) {
      for (const body of gameState.bodies) {
        const bdx = body.x - other.x;
        const bdy = body.y - other.y;
        if (Math.sqrt(bdx * bdx + bdy * bdy) < 80) {
          addSuspicion(ai, other.id, 15, 'near body');
        }
      }
    }
  }
}

function addSuspicion(ai, targetId, amount, reason) {
  if (!ai.memory.suspicions[targetId]) ai.memory.suspicions[targetId] = 0;
  ai.memory.suspicions[targetId] = Math.min(100, ai.memory.suspicions[targetId] + amount);
}

// ── CREWMATE AI ──────────────────────────────────────────────
function updateCrewmateAI(ai, gameState, navGrid, mapDef, dt) {
  // Check for dead bodies nearby
  if (gameState.bodies && gameState.bodies.length > 0) {
    for (const body of gameState.bodies) {
      const dx = body.x - ai.x;
      const dy = body.y - ai.y;
      if (Math.sqrt(dx * dx + dy * dy) < 100) {
        const cfg = ai.cfg;
        if (Math.random() < cfg.reportChance && ai.state !== AI_STATES.REPORTING) {
          ai.state = AI_STATES.REPORTING;
          ai.reportedBody = body;
          // Add suspicion to players recently seen in that area
          for (const [pid, seen] of Object.entries(ai.memory.lastSeenWith)) {
            if (seen.room === ai.currentRoom) {
              addSuspicion(ai, Number(pid), 30, 'near death scene');
            }
          }
          gameState.pendingReport = { reporter: ai, body };
          return;
        }
      }
    }
  }

  // Fix sabotages urgently
  if (gameState.activeSabotage) {
    const sab = gameState.activeSabotage;
    const target = mapDef.sabotageTargets[sab.type];
    if (target && !sab.beingFixed) {
      sab.beingFixed = ai.id;
      moveTo(ai, target.x, target.y, navGrid);
      if (distanceTo(ai, target) < 40) {
        ai.state = AI_STATES.DOING_TASK;
        ai.taskTimer = 3;
        ai.onTaskComplete = () => {
          gameState.activeSabotage = null;
          sab.beingFixed = null;
        };
      }
      return;
    }
  }

  // Do assigned tasks
  const remaining = ai.assignedTasks.filter(tid =>
    !ai.completedTasks.includes(tid)
  );

  if (remaining.length > 0 && Math.random() < ai.cfg.taskFocus) {
    const taskId = remaining[0];
    const task = mapDef.tasks.find(t => t.id === taskId);
    if (task) {
      if (ai.state !== AI_STATES.DOING_TASK) {
        moveTo(ai, task.x, task.y, navGrid);
        if (distanceTo(ai, task) < 30) {
          ai.state = AI_STATES.DOING_TASK;
          ai.taskTimer = 2 + Math.random() * 3;
          ai.onTaskComplete = () => {
            ai.completedTasks.push(taskId);
            ai.state = AI_STATES.WANDERING;
            gameState.taskProgress = countCompletedTasks(gameState);
          };
        }
      } else {
        ai.taskTimer -= dt;
        if (ai.taskTimer <= 0 && ai.onTaskComplete) {
          ai.onTaskComplete();
          ai.onTaskComplete = null;
        }
      }
      return;
    }
  }

  // Wander naturally
  doWander(ai, mapDef, navGrid, dt);
}

// ── IMPOSTOR AI ──────────────────────────────────────────────
function updateImpostorAI(ai, gameState, navGrid, mapDef, dt) {
  const aliveCrewmates = gameState.players.filter(
    p => p.isAlive && p.role !== PLAYER_ROLES.IMPOSTOR && p.id !== ai.id
  );

  if (aliveCrewmates.length === 0) return;

  // Decide to sabotage
  if (ai.sabotageCD <= 0 && Math.random() < 0.002 && !gameState.activeSabotage) {
    const types = ['lights', 'doors', 'reactor', 'oxygen'];
    const type = types[Math.floor(Math.random() * types.length)];
    gameState.activeSabotage = { type, timer: type === 'reactor' || type === 'oxygen' ? 45 : 20, beingFixed: null };
    ai.sabotageCD = 30;
  }

  // Look for kill opportunity
  if (ai.killCooldown <= 0) {
    // Find closest crewmate
    let closestCrew = null;
    let closestDist = Infinity;
    for (const p of aliveCrewmates) {
      const dx = p.x - ai.x;
      const dy = p.y - ai.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      // Check no witnesses
      const hasWitness = aliveCrewmates.some(w => {
        if (w.id === p.id) return false;
        const wx = w.x - ai.x;
        const wy = w.y - ai.y;
        return Math.sqrt(wx * wx + wy * wy) < 150;
      });
      if (!hasWitness && dist < closestDist) {
        closestDist = dist;
        closestCrew = p;
      }
    }

    if (closestCrew && closestDist < KILL_DISTANCE + 30) {
      // Kill!
      closestCrew.isAlive = false;
      closestCrew.isDead = true;
      closestCrew.killedBy = ai.id;
      gameState.bodies = gameState.bodies || [];
      gameState.bodies.push({ id: closestCrew.id, x: closestCrew.x, y: closestCrew.y, reportedBy: null });
      ai.killCooldown = gameState.settings.killCooldown;
      // Frame someone
      const innocent = aliveCrewmates.find(p => p.id !== closestCrew.id);
      if (innocent) addSuspicion(ai, innocent.id, -10, 'framing');
      ai.state = AI_STATES.WANDERING;
      return;
    }

    // Chase if very close and isolated
    if (closestCrew && closestDist < 200) {
      const hasWitness = aliveCrewmates.some(w => {
        if (w.id === closestCrew.id) return false;
        const wx = w.x - ai.x;
        const wy = w.y - ai.y;
        return Math.sqrt(wx * wx + wy * wy) < 200;
      });
      if (!hasWitness) {
        ai.state = AI_STATES.CHASING;
        moveTo(ai, closestCrew.x, closestCrew.y, navGrid);
        return;
      }
    }
  }

  // Fake tasks (stand near task locations)
  if (ai.state === AI_STATES.WANDERING && Math.random() < 0.003) {
    const task = mapDef.tasks[Math.floor(Math.random() * mapDef.tasks.length)];
    moveTo(ai, task.x, task.y, navGrid);
    ai.state = AI_STATES.DOING_TASK;
    ai.taskTimer = 2 + Math.random() * 2;
    ai.onTaskComplete = () => { ai.state = AI_STATES.WANDERING; };
    return;
  }

  if (ai.state === AI_STATES.DOING_TASK) {
    ai.taskTimer -= dt;
    if (ai.taskTimer <= 0 && ai.onTaskComplete) {
      ai.onTaskComplete();
      ai.onTaskComplete = null;
    }
    return;
  }

  // Use vents to escape
  if (ai.ventCooldown <= 0 && ai.path.length === 0 && Math.random() < 0.005) {
    const nearVent = mapDef.vents.find(v => distanceTo(ai, v) < 50);
    if (nearVent && nearVent.connected.length > 0) {
      const destVentId = nearVent.connected[Math.floor(Math.random() * nearVent.connected.length)];
      const destVent = mapDef.vents.find(v => v.id === destVentId);
      if (destVent) {
        ai.x = destVent.x;
        ai.y = destVent.y;
        ai.ventCooldown = 15;
        ai.state = AI_STATES.WANDERING;
        return;
      }
    }
  }

  doWander(ai, mapDef, navGrid, dt);
}

// ── Wander behaviour ─────────────────────────────────────────
function doWander(ai, mapDef, navGrid, dt) {
  if (ai.path.length === 0 || ai.wanderTimer <= 0) {
    ai.wanderTimer = 3 + Math.random() * 5;
    const rects = [...mapDef.rooms, ...mapDef.corridors];
    const rect = rects[Math.floor(Math.random() * rects.length)];
    const wx = rect.x + Math.random() * rect.w;
    const wy = rect.y + Math.random() * rect.h;
    const snapped = snapToWalkable(navGrid, wx, wy);
    moveTo(ai, snapped.x, snapped.y, navGrid);
    ai.state = AI_STATES.WANDERING;
  }
  ai.wanderTimer -= dt;
}

// ── Movement helpers ─────────────────────────────────────────
function moveTo(ai, tx, ty, navGrid) {
  const path = findPath(navGrid, ai.x, ai.y, tx, ty);
  ai.path = path;
  ai.pathTarget = { x: tx, y: ty };
}

function followPath(ai, navGrid, mapDef, dt) {
  if (ai.state === AI_STATES.DOING_TASK) return;
  if (!ai.path || ai.path.length === 0) return;

  const next = ai.path[0];
  const dx = next.x - ai.x;
  const dy = next.y - ai.y;
  const dist = Math.sqrt(dx * dx + dy * dy);

  if (dist < 4) {
    ai.path.shift();
    return;
  }

  const spd = ai.speed * 60 * dt;
  ai.x += (dx / dist) * spd;
  ai.y += (dy / dist) * spd;

  // Update facing
  if (Math.abs(dx) > Math.abs(dy)) {
    ai.facing = dx > 0 ? 'right' : 'left';
  }
}

function distanceTo(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return Math.sqrt(dx * dx + dy * dy);
}

// ── Meeting AI: generate dialogue ────────────────────────────
export function generateDialogue(ai, allPlayers, bodies, gameState) {
  const lines = [];
  const mem = ai.memory;
  const alive = allPlayers.filter(p => p.isAlive);
  const cfg = ai.cfg;

  // Impostor lines (lying)
  if (ai.role === PLAYER_ROLES.IMPOSTOR && Math.random() < cfg.bluffChance) {
    const innocentVictim = alive.filter(p => p.role !== PLAYER_ROLES.IMPOSTOR && p.id !== ai.id);
    if (innocentVictim.length > 0) {
      const target = innocentVictim[Math.floor(Math.random() * innocentVictim.length)];
      const fabricatedRoom = gameState.mapDef.rooms[Math.floor(Math.random() * gameState.mapDef.rooms.length)];
      lines.push(`I saw ${target.name} in ${fabricatedRoom.label} right before the body was found.`);
      ai.accusationTarget = target.id;
    }
    if (bodies.length > 0 && Math.random() < 0.4) {
      const fakeAlias = alive.filter(p => p.id !== ai.id && p.role !== PLAYER_ROLES.IMPOSTOR);
      if (fakeAlias.length > 0) {
        const t = fakeAlias[Math.floor(Math.random() * fakeAlias.length)];
        lines.push(`${t.name} was acting really suspicious near me earlier.`);
      }
    }
    lines.push(getPersonalityLine(ai.personality, 'defend'));
  } else {
    // Crewmate lines
    const highestSuspect = getHighestSuspect(mem.suspicions, alive, ai);
    if (highestSuspect && mem.suspicions[highestSuspect.id] > 30) {
      const seen = mem.lastSeenWith[highestSuspect.id];
      if (seen) {
        const roomName = gameState.mapDef.rooms.find(r => r.id === seen.room)?.label || 'somewhere';
        lines.push(`I saw ${highestSuspect.name} in ${roomName}.`);
      }
      if (bodies.length > 0) {
        lines.push(`${highestSuspect.name} was near where the body was found.`);
      }
      ai.accusationTarget = highestSuspect.id;
    } else {
      lines.push(getPersonalityLine(ai.personality, 'neutral'));
    }

    // Defensive if someone accused them
    if (gameState.lastAccusation && gameState.lastAccusation.target === ai.id) {
      lines.push(getPersonalityLine(ai.personality, 'defend'));
      const accuser = allPlayers.find(p => p.id === gameState.lastAccusation.accuserId);
      if (accuser) {
        lines.push(`${accuser.name} is deflecting. Look at them instead.`);
        ai.accusationTarget = accuser.id;
      }
    }
  }

  if (lines.length === 0) {
    lines.push(getPersonalityLine(ai.personality, 'idle'));
  }

  return lines.slice(0, 3);
}

function getHighestSuspect(suspicions, alivePlayers, self) {
  let best = null;
  let bestScore = 0;
  for (const p of alivePlayers) {
    if (p.id === self.id) continue;
    const score = suspicions[p.id] || 0;
    if (score > bestScore) { bestScore = score; best = p; }
  }
  return best;
}

const PERSONALITY_LINES = {
  Honest: {
    neutral: ['I was in {room} doing tasks.', 'I have no idea who did it.', "I'm just trying to finish my tasks."],
    defend:  ['I swear I was doing my tasks!', "I didn't do anything!", 'Check the task bar — I completed mine.'],
    idle:    ['I trust most of you.', "Nothing suspicious from my end.", 'Keep doing tasks everyone.'],
  },
  Liar: {
    neutral: ['I was watching everyone closely.', "Nothing happened near me — I'm sure.", 'Trust me on this one.'],
    defend:  ["That's totally wrong, I was nowhere near there.", 'You have zero proof!', "Why would I be the impostor?"],
    idle:    ['Someone here is lying — and it\'s not me.', 'I have an alibi.', "Focus on the evidence."],
  },
  Aggressive: {
    neutral: ['Someone is lying right now!', 'Stop wasting time — just vote!', 'I know who it is.'],
    defend:  ['Back off! I was doing tasks!', 'You\'re dead wrong.', "Come at me then — VOTE ME and see!"],
    idle:    ['Anyone acting sus gets my vote.', 'I\'m watching everyone.', 'This is obvious if you think.'],
  },
  Quiet: {
    neutral: ["I don't have much to say.", 'Just... watch carefully.', 'Skip if unsure.'],
    defend:  ["I wasn't there.", "I don't know why you suspect me.", 'Check others first.'],
    idle:    ['...', 'I agree with what was said.', 'Skip.'],
  },
  Detective: {
    neutral: ['Based on the pattern, it has to be someone who was alone.', 'Timeline matters here — follow it.', "Check who wasn't visible during the kill window."],
    defend:  ['My alibi is solid — I was in a public room.', 'Accuse me with facts, not feelings.', "I can account for every second."],
    idle:    ['Cross-reference everyone\'s stories.', 'The pattern points to one person.', "I'm still analysing."],
  },
  Random: {
    neutral: ['Uh... I dunno.', "Could be anyone honestly.", "I'll just vote randomly at this point."],
    defend:  ["WHAT?! No way!", "Why me though?!", "I literally had nothing to do with it!"],
    idle:    ['Vote whoever.', "I'm confused.", "Does it even matter?"],
  },
  Nervous: {
    neutral: ["Oh no... um... I was in... I think cafeteria?", "Please don\'t vote me I\'m so scared.", "I kept to myself, I promise!"],
    defend:  ["I\'m shaking right now, I did nothing wrong!", "Please believe me!!!", "Oh god oh no..."],
    idle:    ["Is it safe to trust anyone?", "I\'m scared of who it might be.", "Everyone looks suspicious to me now."],
  },
  Overconfident: {
    neutral: ["Obviously I know who it is.", "I\'ve already figured this out.", "Trust me, I\'m basically a detective."],
    defend:  ["Me? Seriously? I\'m clearly the most trustworthy here.", "You\'re wasting time suspecting me.", "This is embarrassing — it\'s not me."],
    idle:    ["I\'ve got this game figured out.", "My read is perfect.", "Vote who I say and we win."],
  },
};

function getPersonalityLine(personality, type) {
  const lines = PERSONALITY_LINES[personality]?.[type] || PERSONALITY_LINES.Honest[type];
  return lines[Math.floor(Math.random() * lines.length)];
}

// ── Voting logic ─────────────────────────────────────────────
export function computeVote(ai, allPlayers, accusation, gameState) {
  const alive = allPlayers.filter(p => p.isAlive && p.id !== ai.id);
  if (alive.length === 0) return null;

  const cfg = ai.cfg;

  // Skip vote with some probability based on personality
  const skipChance = ai.personality === 'Quiet' ? 0.3 : ai.personality === 'Random' ? 0.2 : 0.08;
  if (Math.random() < skipChance) return 'skip';

  // If someone was accused, consider bandwagon
  if (accusation && Math.random() < 0.4) {
    const accused = alive.find(p => p.id === accusation.targetId);
    if (accused) return accused.id;
  }

  // Vote based on personal suspicion
  let voteTarget = null;
  let maxSuspicion = 0;
  for (const p of alive) {
    let suspicion = ai.memory.suspicions[p.id] || 0;
    // Add noise inversely proportional to accuracy
    suspicion += (Math.random() - 0.5) * (1 - cfg.voteAccuracy) * 80;
    if (suspicion > maxSuspicion) {
      maxSuspicion = suspicion;
      voteTarget = p.id;
    }
  }

  // Impostors try not to vote each other
  if (ai.role === PLAYER_ROLES.IMPOSTOR) {
    const target = allPlayers.find(p => p.id === voteTarget);
    if (target && target.role === PLAYER_ROLES.IMPOSTOR) {
      const crews = alive.filter(p => p.role !== PLAYER_ROLES.IMPOSTOR);
      if (crews.length > 0) {
        voteTarget = crews[Math.floor(Math.random() * crews.length)].id;
      }
    }
  }

  return voteTarget || 'skip';
}

// ── Count completed tasks (all crewmates) ────────────────────
export function countCompletedTasks(gameState) {
  let done = 0;
  let total = 0;
  for (const p of gameState.players) {
    if (p.role === PLAYER_ROLES.CREWMATE) {
      total += p.assignedTasks.length;
      done += p.completedTasks.length;
    }
  }
  return { done, total };
}

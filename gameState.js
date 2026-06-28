// ============================================================
// GAME STATE — central store, player creation, game loop hooks
// ============================================================

import {
  PLAYER_ROLES, PLAYER_COLORS, AI_NAMES, AI_PERSONALITIES,
  HATS, SKINS, PETS, DEFAULT_SETTINGS,
} from './constants.js';
import { MAP_DATA } from './maps.js';
import { buildNavGrid } from './pathfinding.js';
import { createAI, countCompletedTasks } from './ai.js';

let _idCounter = 0;
const nextId = () => ++_idCounter;

/** Shuffle array in-place */
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Pick N random unique items from an array */
function pickN(arr, n) {
  return shuffle([...arr]).slice(0, n);
}

/** Assign tasks to a player from the map's task list */
function assignTasks(mapDef, numTasks) {
  const taskIds = mapDef.tasks.map(t => t.id);
  return pickN(taskIds, Math.min(numTasks, taskIds.length));
}

/** Build player object for the human player */
function createHumanPlayer(customization, role, mapDef, settings) {
  const spawn = mapDef.spawnPoints[0];
  const tasks = assignTasks(mapDef, settings.commonTasks + settings.shortTasks + settings.longTasks);
  return {
    id: nextId(),
    name: customization.name || 'You',
    color: customization.color,
    colorIndex: customization.colorIndex,
    hat: customization.hat,
    skin: customization.skin,
    pet: customization.pet,
    role,
    isAI: false,
    isAlive: true,
    isDead: false,
    x: spawn.x + 10,
    y: spawn.y,
    speed: settings.playerSpeed / 40,
    facing: 'right',
    assignedTasks: tasks,
    completedTasks: [],
    killedBy: null,
    memory: { witnessedEvents: [], bodyLocations: [], suspicions: {}, alibisByPlayer: {}, lastSeenWith: {} },
    currentRoom: null,
    killCooldown: 0,
    accusationTarget: null,
    voteTarget: null,
    path: [],
    animFrame: 0,
  };
}

/** Build the full initial game state */
export function createGameState(settings, customization) {
  _idCounter = 0;

  const mapDef = MAP_DATA[settings.map] || MAP_DATA.skeld;
  const navGrid = buildNavGrid(mapDef);

  // Determine player role
  let playerRole;
  if (settings.playerRole === 'crewmate') playerRole = PLAYER_ROLES.CREWMATE;
  else if (settings.playerRole === 'impostor') playerRole = PLAYER_ROLES.IMPOSTOR;
  else playerRole = Math.random() < (settings.impostorCount / settings.totalPlayers)
    ? PLAYER_ROLES.IMPOSTOR
    : PLAYER_ROLES.CREWMATE;

  const humanPlayer = createHumanPlayer(customization, playerRole, mapDef, settings);

  // Assign AI colors (avoid human color)
  const colorPool = PLAYER_COLORS.filter((_, i) => i !== customization.colorIndex);
  const aiColors = pickN(colorPool, settings.totalPlayers - 1);

  // Assign AI personalities
  const personalities = [...AI_PERSONALITIES];
  const aiPersonalities = [];
  for (let i = 0; i < settings.totalPlayers - 1; i++) {
    aiPersonalities.push(personalities[i % personalities.length]);
  }
  shuffle(aiPersonalities);

  // Determine impostors among AIs
  let impostorSlotsForAI = settings.impostorCount - (playerRole === PLAYER_ROLES.IMPOSTOR ? 1 : 0);
  impostorSlotsForAI = Math.max(0, impostorSlotsForAI);

  const aiRoles = [];
  for (let i = 0; i < settings.totalPlayers - 1; i++) {
    aiRoles.push(i < impostorSlotsForAI ? PLAYER_ROLES.IMPOSTOR : PLAYER_ROLES.CREWMATE);
  }
  shuffle(aiRoles);

  const aiNames = pickN(AI_NAMES, settings.totalPlayers - 1);

  const aiPlayers = aiColors.map((col, i) => {
    const tasks = assignTasks(mapDef, settings.commonTasks + settings.shortTasks + settings.longTasks);
    const ai = createAI(
      nextId(),
      aiNames[i],
      col,
      PLAYER_COLORS.indexOf(col),
      aiPersonalities[i],
      aiRoles[i],
      mapDef,
      tasks,
    );
    // Randomize cosmetics
    ai.hat = HATS[Math.floor(Math.random() * HATS.length)];
    ai.skin = SKINS[Math.floor(Math.random() * SKINS.length)];
    ai.pet = PETS[Math.floor(Math.random() * PETS.length)];
    return ai;
  });

  const players = [humanPlayer, ...aiPlayers];

  // Task progress
  const totalTasks = players
    .filter(p => p.role === PLAYER_ROLES.CREWMATE)
    .reduce((sum, p) => sum + p.assignedTasks.length, 0);

  return {
    settings,
    customization,
    mapDef,
    navGrid,
    players,
    humanPlayer,
    bodies: [],
    activeSabotage: null,
    taskProgress: { done: 0, total: totalTasks },
    elapsed: 0,
    phase: 'playing',             // 'playing' | 'meeting' | 'voting' | 'eject'
    meetingCaller: null,
    meetingBody: null,
    discussionTimer: settings.discussionTime,
    votingTimer: settings.votingTime,
    votes: {},                    // { playerId: targetId | 'skip' }
    emergencyUsed: {},            // { playerId: count }
    pendingReport: null,
    lastAccusation: null,
    chatLog: [],                  // [ { playerId, name, color, text } ]
    meetingPhase: 'discussion',   // 'discussion' | 'voting' | 'result'
    ejectedPlayer: null,
    winner: null,
    sabotageCriticalTimer: 0,
    activeTask: null,             // task being done by human
    camera: { x: 0, y: 0 },
  };
}

/** Check win/lose conditions */
export function checkWinConditions(gs) {
  const alivePlayers = gs.players.filter(p => p.isAlive);
  const aliveImpostors = alivePlayers.filter(p => p.role === PLAYER_ROLES.IMPOSTOR);
  const aliveCrewmates = alivePlayers.filter(p => p.role === PLAYER_ROLES.CREWMATE);

  // Impostor win: impostors >= crewmates
  if (aliveImpostors.length >= aliveCrewmates.length) {
    return { winner: 'impostors' };
  }
  // Impostor win: all crewmates dead
  if (aliveCrewmates.length === 0) {
    return { winner: 'impostors' };
  }
  // Crewmate win: all impostors ejected/killed
  if (aliveImpostors.length === 0) {
    return { winner: 'crewmates' };
  }
  // Crewmate win: all tasks done
  if (gs.taskProgress.done >= gs.taskProgress.total && gs.taskProgress.total > 0) {
    return { winner: 'crewmates' };
  }
  // Impostor win: sabotage timer ran out
  if (gs.activeSabotage && gs.sabotageCriticalTimer <= 0 &&
      (gs.activeSabotage.type === 'reactor' || gs.activeSabotage.type === 'oxygen')) {
    return { winner: 'impostors' };
  }
  return null;
}

/** Process votes and determine ejection */
export function tallyVotes(gs) {
  const voteCounts = {};
  let skipCount = 0;

  for (const [, target] of Object.entries(gs.votes)) {
    if (target === 'skip' || target === null) {
      skipCount++;
    } else {
      voteCounts[target] = (voteCounts[target] || 0) + 1;
    }
  }

  let maxVotes = skipCount;
  let ejected = null;
  let tied = false;

  for (const [pid, count] of Object.entries(voteCounts)) {
    if (count > maxVotes) {
      maxVotes = count;
      ejected = Number(pid);
      tied = false;
    } else if (count === maxVotes) {
      tied = true;
    }
  }

  if (tied) ejected = null;

  return { ejected, skipCount, voteCounts, tied };
}

/** Save settings to localStorage */
export function saveSettings(settings) {
  try {
    localStorage.setItem('among_us_settings', JSON.stringify(settings));
  } catch (_) {}
}

/** Load settings from localStorage */
export function loadSettings() {
  try {
    const s = localStorage.getItem('among_us_settings');
    if (s) return { ...DEFAULT_SETTINGS, ...JSON.parse(s) };
  } catch (_) {}
  return { ...DEFAULT_SETTINGS };
}

/** Save customization to localStorage */
export function saveCustomization(c) {
  try {
    localStorage.setItem('among_us_custom', JSON.stringify(c));
  } catch (_) {}
}

/** Load customization from localStorage */
export function loadCustomization() {
  try {
    const c = localStorage.getItem('among_us_custom');
    if (c) return JSON.parse(c);
  } catch (_) {}
  return {
    name: 'Crew',
    colorIndex: 0,
    color: { name: 'Red', hex: '#c51111', dark: '#7a0000' },
    hat: 'None',
    skin: 'None',
    pet: 'None',
  };
}

// ============================================================
// GAME CONSTANTS
// ============================================================

export const GAME_STATES = {
  MENU: 'menu',
  LOBBY: 'lobby',
  SETTINGS: 'settings',
  CUSTOMIZE: 'customize',
  PLAYING: 'playing',
  MEETING: 'meeting',
  TASK: 'task',
  WIN: 'win',
  LOSE: 'lose',
};

export const PLAYER_ROLES = {
  CREWMATE: 'crewmate',
  IMPOSTOR: 'impostor',
};

export const PLAYER_COLORS = [
  { name: 'Red', hex: '#c51111', dark: '#7a0000' },
  { name: 'Blue', hex: '#132ed2', dark: '#0a1a8a' },
  { name: 'Green', hex: '#117f2d', dark: '#065018' },
  { name: 'Purple', hex: '#6b2fbb', dark: '#3d1a6e' },
  { name: 'Yellow', hex: '#f5f557', dark: '#b8b800' },
  { name: 'Black', hex: '#3f474e', dark: '#1a1e22' },
  { name: 'White', hex: '#d7e1f1', dark: '#8a96b0' },
  { name: 'Orange', hex: '#f07d0c', dark: '#a04d00' },
  { name: 'Pink', hex: '#ec54bb', dark: '#a0007a' },
  { name: 'Brown', hex: '#71491e', dark: '#3d2200' },
  { name: 'Cyan', hex: '#38fedc', dark: '#00c4aa' },
  { name: 'Lime', hex: '#50ef39', dark: '#25a015' },
  { name: 'Maroon', hex: '#6b2737', dark: '#3a1020' },
  { name: 'Rose', hex: '#ec7578', dark: '#b03035' },
  { name: 'Coral', hex: '#ff8c63', dark: '#c04a20' },
];

export const HATS = [
  'None', 'Top Hat', 'Baseball Cap', 'Party Hat', 'Crown',
  'Propeller', 'Sheriff', 'Straw Hat', 'Fedora', 'Beanie',
  'Antlers', 'Flower', 'Halo', 'Leaf', 'Chef Hat',
];

export const SKINS = [
  'None', 'Astronaut', 'Suit', 'Police', 'Military',
  'Doctor', 'Mechanic', 'Scientist', 'Chef', 'Clown',
];

export const PETS = [
  'None', 'Dog', 'Cat', 'Hamster', 'Robot',
  'UFO', 'Alien', 'Ghost', 'Baby', 'Brainslug',
];

export const AI_NAMES = [
  'Aria', 'Blaze', 'Cipher', 'Dex', 'Echo',
  'Flux', 'Glitch', 'Hex', 'Iris', 'Jinx',
  'Kova', 'Lyra', 'Mox', 'Nova', 'Orion',
  'Pixel', 'Quark', 'Raze', 'Sable', 'Titan',
  'Uma', 'Vex', 'Wren', 'Xen', 'Yuki', 'Zane',
];

export const AI_PERSONALITIES = [
  'Honest', 'Liar', 'Aggressive', 'Quiet',
  'Detective', 'Random', 'Nervous', 'Overconfident',
];

export const TASK_TYPES = {
  WIRING: 'wiring',
  CARD_SWIPE: 'card_swipe',
  UPLOAD: 'upload',
  FUEL: 'fuel',
  REACTOR: 'reactor',
  SIMON_SAYS: 'simon_says',
  GARBAGE: 'garbage',
  ALIGN_ENGINE: 'align_engine',
  DIVERT_POWER: 'divert_power',
  CALIBRATE: 'calibrate',
  SHIELDS: 'shields',
};

export const SABOTAGE_TYPES = {
  REACTOR: 'reactor',
  OXYGEN: 'oxygen',
  LIGHTS: 'lights',
  COMMUNICATIONS: 'communications',
  DOORS: 'doors',
};

export const KILL_DISTANCE = 60;
export const PLAYER_SPEED = 2.5;
export const AI_SPEED = 2.0;
export const VISION_RADIUS = 200;
export const IMPOSTOR_VISION = 250;
export const TILE_SIZE = 40;

export const DEFAULT_SETTINGS = {
  totalPlayers: 10,
  impostorCount: 2,
  playerRole: 'random',
  playerSpeed: 100,
  aiSpeed: 80,
  killCooldown: 30,
  killDistance: 1,
  visionMultiplier: 1,
  emergencyMeetings: 1,
  emergencyCooldown: 15,
  discussionTime: 30,
  votingTime: 60,
  anonymousVoting: false,
  confirmEjects: true,
  commonTasks: 1,
  shortTasks: 2,
  longTasks: 1,
  map: 'skeld',
};

export const MAPS = {
  skeld: {
    name: 'The Skeld',
    width: 1200,
    height: 800,
    description: 'The classic spaceship',
  },
  polus: {
    name: 'Polus',
    width: 1400,
    height: 900,
    description: 'An icy planet base',
  },
};

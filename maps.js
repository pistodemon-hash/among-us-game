// ============================================================
// MAP DEFINITIONS — rooms, walls, tasks, vents, cameras
// ============================================================

export const SKELD_MAP = {
  id: 'skeld',
  name: 'The Skeld',
  bgColor: '#1a1a2e',
  width: 1200,
  height: 800,

  // Rooms: id, label, x, y, w, h, color
  rooms: [
    { id: 'cafeteria',    label: 'Cafeteria',    x: 400, y: 20,  w: 280, h: 180, color: '#16213e' },
    { id: 'weapons',      label: 'Weapons',       x: 700, y: 20,  w: 200, h: 130, color: '#0f3460' },
    { id: 'nav',          label: 'Navigation',    x: 900, y: 20,  w: 280, h: 180, color: '#0f3460' },
    { id: 'o2',           label: 'O2',            x: 700, y: 160, w: 150, h: 130, color: '#16213e' },
    { id: 'shields',      label: 'Shields',       x: 900, y: 200, w: 220, h: 150, color: '#16213e' },
    { id: 'comms',        label: 'Communications',x: 700, y: 550, w: 180, h: 150, color: '#0f3460' },
    { id: 'storage',      label: 'Storage',       x: 400, y: 550, w: 200, h: 200, color: '#16213e' },
    { id: 'admin',        label: 'Admin',         x: 620, y: 370, w: 180, h: 160, color: '#0f3460' },
    { id: 'electrical',   label: 'Electrical',    x: 100, y: 430, w: 200, h: 150, color: '#16213e' },
    { id: 'lower_engine', label: 'Lower Engine',  x: 20,  y: 570, w: 200, h: 150, color: '#0f3460' },
    { id: 'upper_engine', label: 'Upper Engine',  x: 20,  y: 200, w: 200, h: 150, color: '#0f3460' },
    { id: 'reactor',      label: 'Reactor',       x: 20,  y: 350, w: 200, h: 200, color: '#16213e' },
    { id: 'medbay',       label: 'MedBay',        x: 300, y: 200, w: 180, h: 150, color: '#16213e' },
    { id: 'security',     label: 'Security',      x: 230, y: 350, w: 150, h: 130, color: '#0f3460' },
  ],

  // Corridors connecting rooms
  corridors: [
    { x: 540, y: 140, w: 160, h: 40 },  // Cafeteria → O2
    { x: 700, y: 140, w: 40,  h: 80 },  // O2 North
    { x: 850, y: 140, w: 80,  h: 40 },  // O2 → Weapons
    { x: 960, y: 140, w: 40,  h: 80 },  // Nav South
    { x: 300, y: 140, w: 140, h: 40 },  // Cafeteria West
    { x: 300, y: 300, w: 40,  h: 80 },  // MedBay South
    { x: 220, y: 350, w: 80,  h: 40 },  // MedBay → Security
    { x: 220, y: 390, w: 40,  h: 90 },  // Security South
    { x: 200, y: 470, w: 80,  h: 40 },  // Electrical East
    { x: 180, y: 540, w: 40,  h: 80 },  // Lower Engine North
    { x: 200, y: 350, w: 40,  h: 80 },  // Upper Engine South
    { x: 380, y: 560, w: 60,  h: 40 },  // Storage West
    { x: 600, y: 560, w: 80,  h: 40 },  // Comms West
    { x: 620, y: 480, w: 40,  h: 80 },  // Admin South
    { x: 800, y: 480, w: 80,  h: 40 },  // Comms East
    { x: 880, y: 340, w: 40,  h: 140 }, // Shields West
  ],

  // Tasks: id, roomId, label, type, x, y
  tasks: [
    { id: 't1',  roomId: 'cafeteria',    label: 'Fix Wiring',        type: 'wiring',       x: 450, y: 80 },
    { id: 't2',  roomId: 'cafeteria',    label: 'Upload Data',       type: 'upload',       x: 600, y: 60 },
    { id: 't3',  roomId: 'weapons',      label: 'Clear Asteroids',   type: 'calibrate',    x: 750, y: 80 },
    { id: 't4',  roomId: 'nav',          label: 'Chart Course',      type: 'align_engine', x: 950, y: 90 },
    { id: 't5',  roomId: 'nav',          label: 'Fix Wiring',        type: 'wiring',       x: 1080,y: 120 },
    { id: 't6',  roomId: 'o2',           label: 'Clean Filter',      type: 'card_swipe',   x: 730, y: 220 },
    { id: 't7',  roomId: 'shields',      label: 'Prime Shields',     type: 'shields',      x: 960, y: 260 },
    { id: 't8',  roomId: 'comms',        label: 'Download Data',     type: 'upload',       x: 750, y: 600 },
    { id: 't9',  roomId: 'admin',        label: 'Swipe Card',        type: 'card_swipe',   x: 660, y: 420 },
    { id: 't10', roomId: 'electrical',   label: 'Fix Wiring',        type: 'wiring',       x: 150, y: 480 },
    { id: 't11', roomId: 'electrical',   label: 'Divert Power',      type: 'divert_power', x: 250, y: 500 },
    { id: 't12', roomId: 'lower_engine', label: 'Fuel Engine',       type: 'fuel',         x: 80,  y: 620 },
    { id: 't13', roomId: 'upper_engine', label: 'Fuel Engine',       type: 'fuel',         x: 80,  y: 250 },
    { id: 't14', roomId: 'reactor',      label: 'Reactor Startup',   type: 'reactor',      x: 80,  y: 400 },
    { id: 't15', roomId: 'medbay',       label: 'Submit Scan',       type: 'shields',      x: 360, y: 270 },
    { id: 't16', roomId: 'security',     label: 'Fix Wiring',        type: 'wiring',       x: 270, y: 400 },
    { id: 't17', roomId: 'storage',      label: 'Garbage Disposal',  type: 'garbage',      x: 480, y: 610 },
    { id: 't18', roomId: 'storage',      label: 'Fuel Engines',      type: 'fuel',         x: 440, y: 680 },
  ],

  // Vents: id, x, y, connected[]
  vents: [
    { id: 'v1', x: 555, y: 100, roomId: 'cafeteria',    connected: ['v6'] },
    { id: 'v2', x: 965, y: 100, roomId: 'nav',          connected: ['v3'] },
    { id: 'v3', x: 965, y: 280, roomId: 'shields',      connected: ['v2', 'v4'] },
    { id: 'v4', x: 795, y: 560, roomId: 'comms',        connected: ['v3'] },
    { id: 'v5', x: 155, y: 480, roomId: 'electrical',   connected: ['v6', 'v7'] },
    { id: 'v6', x: 280, y: 390, roomId: 'security',     connected: ['v1', 'v5'] },
    { id: 'v7', x: 80,  y: 590, roomId: 'lower_engine', connected: ['v5', 'v8'] },
    { id: 'v8', x: 80,  y: 260, roomId: 'upper_engine', connected: ['v7'] },
  ],

  // Cameras
  cameras: [
    { id: 'c1', x: 900, y: 160, label: 'Navigation' },
    { id: 'c2', x: 200, y: 480, label: 'Electrical' },
    { id: 'c3', x: 650, y: 570, label: 'Storage' },
  ],

  // Emergency button
  emergencyButton: { x: 540, y: 120, roomId: 'cafeteria' },

  // Sabotage targets
  sabotageTargets: {
    reactor:  { x: 80,  y: 400 },
    oxygen:   { x: 730, y: 200 },
    lights:   { x: 175, y: 480 },
    comms:    { x: 790, y: 600 },
  },

  // Spawn positions
  spawnPoints: [
    { x: 500, y: 120 }, { x: 530, y: 120 }, { x: 560, y: 120 },
    { x: 590, y: 120 }, { x: 620, y: 120 }, { x: 500, y: 150 },
    { x: 530, y: 150 }, { x: 560, y: 150 }, { x: 590, y: 150 },
    { x: 620, y: 150 }, { x: 650, y: 150 }, { x: 480, y: 150 },
    { x: 670, y: 120 }, { x: 450, y: 120 }, { x: 640, y: 150 },
  ],

  // Walkable area check (simplified polygon check will use room+corridor rects)
  walkableRooms: [], // populated at runtime
};

export const POLUS_MAP = {
  id: 'polus',
  name: 'Polus',
  bgColor: '#0d1b2a',
  width: 1400,
  height: 900,

  rooms: [
    { id: 'dropship',   label: 'Dropship',    x: 550, y: 20,  w: 200, h: 150, color: '#1b2838' },
    { id: 'security',   label: 'Security',    x: 100, y: 20,  w: 200, h: 150, color: '#16213e' },
    { id: 'electrical', label: 'Electrical',  x: 100, y: 250, w: 220, h: 160, color: '#0f3460' },
    { id: 'o2',         label: 'O2',          x: 350, y: 250, w: 180, h: 150, color: '#16213e' },
    { id: 'comms',      label: 'Comms',       x: 600, y: 250, w: 180, h: 150, color: '#0f3460' },
    { id: 'weapons',    label: 'Weapons',     x: 850, y: 20,  w: 200, h: 150, color: '#16213e' },
    { id: 'boiler',     label: 'Boiler Room', x: 850, y: 250, w: 200, h: 150, color: '#0f3460' },
    { id: 'lab',        label: 'Laboratory',  x: 1100,y: 250, w: 200, h: 150, color: '#16213e' },
    { id: 'storage',    label: 'Storage',     x: 100, y: 550, w: 220, h: 180, color: '#16213e' },
    { id: 'admin',      label: 'Admin',       x: 400, y: 550, w: 200, h: 150, color: '#0f3460' },
    { id: 'specimens',  label: 'Specimens',   x: 700, y: 550, w: 200, h: 180, color: '#16213e' },
    { id: 'reactor',    label: 'Reactor',     x: 1000,y: 550, w: 220, h: 200, color: '#0f3460' },
  ],

  corridors: [
    { x: 300, y: 60,  w: 260, h: 40 },
    { x: 740, y: 60,  w: 120, h: 40 },
    { x: 220, y: 300, w: 140, h: 40 },
    { x: 530, y: 300, w: 80,  h: 40 },
    { x: 780, y: 300, w: 80,  h: 40 },
    { x: 1000,y: 300, w: 110, h: 40 },
    { x: 180, y: 410, w: 40,  h: 150 },
    { x: 460, y: 410, w: 40,  h: 150 },
    { x: 760, y: 410, w: 40,  h: 150 },
    { x: 1060,y: 410, w: 40,  h: 150 },
    { x: 320, y: 590, w: 90,  h: 40 },
    { x: 600, y: 590, w: 110, h: 40 },
    { x: 900, y: 590, w: 110, h: 40 },
  ],

  tasks: [
    { id: 't1',  roomId: 'dropship',   label: 'Fix Wiring',       type: 'wiring',       x: 600, y: 80 },
    { id: 't2',  roomId: 'security',   label: 'Reboot Wifi',      type: 'card_swipe',   x: 160, y: 100 },
    { id: 't3',  roomId: 'electrical', label: 'Fix Wiring',       type: 'wiring',       x: 150, y: 310 },
    { id: 't4',  roomId: 'o2',         label: 'Monitor Tree',     type: 'shields',      x: 410, y: 310 },
    { id: 't5',  roomId: 'comms',      label: 'Download Data',    type: 'upload',       x: 660, y: 310 },
    { id: 't6',  roomId: 'weapons',    label: 'Fix Weather Node', type: 'align_engine', x: 910, y: 80 },
    { id: 't7',  roomId: 'boiler',     label: 'Open Waterways',   type: 'divert_power', x: 910, y: 310 },
    { id: 't8',  roomId: 'lab',        label: 'Unlock Manifolds', type: 'reactor',      x: 1160,y: 310 },
    { id: 't9',  roomId: 'storage',    label: 'Fuel Engines',     type: 'fuel',         x: 160, y: 620 },
    { id: 't10', roomId: 'admin',      label: 'Swipe Card',       type: 'card_swipe',   x: 460, y: 610 },
    { id: 't11', roomId: 'specimens',  label: 'Record Temp',      type: 'calibrate',    x: 760, y: 620 },
    { id: 't12', roomId: 'reactor',    label: 'Start Reactor',    type: 'reactor',      x: 1060,y: 620 },
  ],

  vents: [
    { id: 'v1', x: 160,  y: 100, roomId: 'security',   connected: ['v2'] },
    { id: 'v2', x: 160,  y: 310, roomId: 'electrical', connected: ['v1', 'v3'] },
    { id: 'v3', x: 160,  y: 620, roomId: 'storage',    connected: ['v2'] },
    { id: 'v4', x: 660,  y: 80,  roomId: 'dropship',   connected: ['v5'] },
    { id: 'v5', x: 910,  y: 80,  roomId: 'weapons',    connected: ['v4', 'v6'] },
    { id: 'v6', x: 1060, y: 620, roomId: 'reactor',    connected: ['v5'] },
  ],

  cameras: [
    { id: 'c1', x: 160, y: 100, label: 'Security' },
    { id: 'c2', x: 660, y: 310, label: 'Comms' },
  ],

  emergencyButton: { x: 640, y: 80, roomId: 'dropship' },

  sabotageTargets: {
    reactor:  { x: 1060, y: 620 },
    oxygen:   { x: 410,  y: 310 },
    lights:   { x: 150,  y: 310 },
    comms:    { x: 660,  y: 310 },
  },

  spawnPoints: [
    { x: 590, y: 100 }, { x: 620, y: 100 }, { x: 650, y: 100 },
    { x: 680, y: 100 }, { x: 710, y: 100 }, { x: 590, y: 130 },
    { x: 620, y: 130 }, { x: 650, y: 130 }, { x: 680, y: 130 },
    { x: 710, y: 130 }, { x: 740, y: 100 }, { x: 560, y: 100 },
    { x: 560, y: 130 }, { x: 740, y: 130 }, { x: 720, y: 100 },
  ],

  walkableRooms: [],
};

export const MAP_DATA = { skeld: SKELD_MAP, polus: POLUS_MAP };

/**
 * Check if a point is inside any walkable rectangle (rooms + corridors).
 * Returns true if walkable.
 */
export function isWalkable(mapDef, px, py, radius = 14) {
  const rects = [...mapDef.rooms, ...mapDef.corridors];
  return rects.some(r =>
    px - radius >= r.x && px + radius <= r.x + r.w &&
    py - radius >= r.y && py + radius <= r.y + r.h
  );
}

/**
 * Get all walkable rects for a map (rooms + corridors).
 */
export function getWalkableRects(mapDef) {
  return [...mapDef.rooms, ...mapDef.corridors];
}

/**
 * Find which room a point is in.
 */
export function getRoomAt(mapDef, px, py) {
  return mapDef.rooms.find(r =>
    px >= r.x && px <= r.x + r.w &&
    py >= r.y && py <= r.y + r.h
  ) || null;
}

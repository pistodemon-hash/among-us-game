// ============================================================
// A* PATHFINDING — grid-based navigation for AI players
// ============================================================

const GRID_CELL = 20; // pixels per grid cell

/**
 * Build a navigation grid from walkable rectangles.
 * @param {object} mapDef - Map definition with rooms and corridors
 * @returns {object} - { grid, cols, rows, cellSize }
 */
export function buildNavGrid(mapDef) {
  const cols = Math.ceil(mapDef.width / GRID_CELL);
  const rows = Math.ceil(mapDef.height / GRID_CELL);
  const grid = new Uint8Array(cols * rows); // 0=blocked, 1=walkable

  const rects = [...mapDef.rooms, ...mapDef.corridors];

  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      const px = gx * GRID_CELL + GRID_CELL / 2;
      const py = gy * GRID_CELL + GRID_CELL / 2;
      const walkable = rects.some(r =>
        px >= r.x + 2 && px <= r.x + r.w - 2 &&
        py >= r.y + 2 && py <= r.y + r.h - 2
      );
      grid[gy * cols + gx] = walkable ? 1 : 0;
    }
  }

  return { grid, cols, rows, cellSize: GRID_CELL };
}

function heuristic(ax, ay, bx, by) {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

/**
 * A* pathfinding. Returns array of {x, y} world-space waypoints, or [].
 * @param {object} navGrid
 * @param {number} startX - world x
 * @param {number} startY - world y
 * @param {number} goalX  - world x
 * @param {number} goalY  - world y
 */
export function findPath(navGrid, startX, startY, goalX, goalY) {
  const { grid, cols, rows, cellSize } = navGrid;

  const toGrid = (wx, wy) => ({
    gx: Math.floor(wx / cellSize),
    gy: Math.floor(wy / cellSize),
  });

  const s = toGrid(startX, startY);
  const g = toGrid(goalX, goalY);

  // Clamp to grid bounds
  s.gx = Math.max(0, Math.min(cols - 1, s.gx));
  s.gy = Math.max(0, Math.min(rows - 1, s.gy));
  g.gx = Math.max(0, Math.min(cols - 1, g.gx));
  g.gy = Math.max(0, Math.min(rows - 1, g.gy));

  if (grid[s.gy * cols + s.gx] === 0) return [];
  if (grid[g.gy * cols + g.gx] === 0) return [];

  const openSet = new Map();
  const cameFrom = new Map();
  const gScore = new Map();
  const fScore = new Map();

  const key = (x, y) => `${x},${y}`;

  const sk = key(s.gx, s.gy);
  gScore.set(sk, 0);
  fScore.set(sk, heuristic(s.gx, s.gy, g.gx, g.gy));
  openSet.set(sk, { gx: s.gx, gy: s.gy });

  const DIRS = [
    [0, -1], [0, 1], [-1, 0], [1, 0],
    [-1, -1], [1, -1], [-1, 1], [1, 1],
  ];

  let iterations = 0;
  const MAX_ITER = 3000;

  while (openSet.size > 0 && iterations < MAX_ITER) {
    iterations++;

    // Get lowest fScore node
    let current = null;
    let lowestF = Infinity;
    for (const [k, node] of openSet) {
      const f = fScore.get(k) ?? Infinity;
      if (f < lowestF) { lowestF = f; current = { k, ...node }; }
    }
    if (!current) break;

    if (current.gx === g.gx && current.gy === g.gy) {
      // Reconstruct path
      const path = [];
      let cur = current.k;
      while (cameFrom.has(cur)) {
        const [cx, cy] = cur.split(',').map(Number);
        path.unshift({
          x: cx * cellSize + cellSize / 2,
          y: cy * cellSize + cellSize / 2,
        });
        cur = cameFrom.get(cur);
      }
      // Smooth path by removing redundant intermediate points
      return smoothPath(path);
    }

    openSet.delete(current.k);

    for (const [dx, dy] of DIRS) {
      const nx = current.gx + dx;
      const ny = current.gy + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (grid[ny * cols + nx] === 0) continue;

      // Diagonal movement cost
      const moveCost = (dx !== 0 && dy !== 0) ? 1.414 : 1;
      const nk = key(nx, ny);
      const tentativeG = (gScore.get(current.k) ?? Infinity) + moveCost;

      if (tentativeG < (gScore.get(nk) ?? Infinity)) {
        cameFrom.set(nk, current.k);
        gScore.set(nk, tentativeG);
        fScore.set(nk, tentativeG + heuristic(nx, ny, g.gx, g.gy));
        openSet.set(nk, { gx: nx, gy: ny });
      }
    }
  }

  return []; // No path found
}

/**
 * Simple path smoothing — remove collinear points.
 */
function smoothPath(path) {
  if (path.length <= 2) return path;
  const result = [path[0]];
  for (let i = 1; i < path.length - 1; i++) {
    const prev = result[result.length - 1];
    const cur = path[i];
    const next = path[i + 1];
    const dx1 = cur.x - prev.x;
    const dy1 = cur.y - prev.y;
    const dx2 = next.x - cur.x;
    const dy2 = next.y - cur.y;
    // Only keep point if direction changes
    if (Math.abs(dx1 * dy2 - dy1 * dx2) > 0.01) {
      result.push(cur);
    }
  }
  result.push(path[path.length - 1]);
  return result;
}

/**
 * Get nearest walkable grid center to a world point.
 */
export function snapToWalkable(navGrid, wx, wy) {
  const { grid, cols, rows, cellSize } = navGrid;
  const gx = Math.max(0, Math.min(cols - 1, Math.floor(wx / cellSize)));
  const gy = Math.max(0, Math.min(rows - 1, Math.floor(wy / cellSize)));

  if (grid[gy * cols + gx] === 1) {
    return { x: gx * cellSize + cellSize / 2, y: gy * cellSize + cellSize / 2 };
  }

  // BFS to find nearest walkable
  const visited = new Set();
  const queue = [[gx, gy]];
  visited.add(`${gx},${gy}`);

  while (queue.length > 0) {
    const [cx, cy] = queue.shift();
    for (const [dx, dy] of [[0,-1],[0,1],[-1,0],[1,0]]) {
      const nx = cx + dx;
      const ny = cy + dy;
      const k = `${nx},${ny}`;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (visited.has(k)) continue;
      visited.add(k);
      if (grid[ny * cols + nx] === 1) {
        return { x: nx * cellSize + cellSize / 2, y: ny * cellSize + cellSize / 2 };
      }
      queue.push([nx, ny]);
    }
  }

  return { x: wx, y: wy };
}

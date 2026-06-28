// ============================================================
// CANVAS RENDERER — map, players, HUD, bodies
// ============================================================

import { PLAYER_ROLES, VISION_RADIUS, IMPOSTOR_VISION } from './constants.js';
import { getRoomAt } from './maps.js';

const PLAYER_RADIUS = 14;
const BODY_RADIUS = 12;

/** Main render function — called each frame */
export function render(ctx, canvas, gs) {
  if (!gs) return;
  const { mapDef, players, humanPlayer, bodies, activeSabotage } = gs;

  // Camera follows human player
  const camX = Math.max(0, Math.min(
    mapDef.width - canvas.width,
    humanPlayer.x - canvas.width / 2
  ));
  const camY = Math.max(0, Math.min(
    mapDef.height - canvas.height,
    humanPlayer.y - canvas.height / 2
  ));
  gs.camera = { x: camX, y: camY };

  // Background
  ctx.fillStyle = mapDef.bgColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.translate(-camX, -camY);

  // Draw map
  drawMap(ctx, mapDef);

  // Draw vents
  drawVents(ctx, mapDef);

  // Draw task markers
  drawTaskMarkers(ctx, gs);

  // Draw bodies
  for (const body of bodies) {
    const deadPlayer = players.find(p => p.id === body.id);
    if (deadPlayer) drawBody(ctx, body, deadPlayer.color);
  }

  // Draw players (alive)
  for (const p of players) {
    if (!p.isAlive) continue;
    const isHuman = p.id === humanPlayer.id;
    drawPlayer(ctx, p, isHuman, gs);
  }

  // Draw emergency button
  drawEmergencyButton(ctx, mapDef);

  ctx.restore();

  // Draw vision overlay for crewmates
  if (humanPlayer.isAlive) {
    drawVisionOverlay(ctx, canvas, gs, camX, camY);
  }

  // Draw sabotage flicker (lights out)
  if (activeSabotage && activeSabotage.type === 'lights') {
    drawLightsOut(ctx, canvas, gs, camX, camY);
  }

  // HUD
  drawHUD(ctx, canvas, gs);
}

function drawMap(ctx, mapDef) {
  // Rooms
  for (const room of mapDef.rooms) {
    ctx.fillStyle = room.color;
    ctx.fillRect(room.x, room.y, room.w, room.h);
    ctx.strokeStyle = '#2a4a8a';
    ctx.lineWidth = 2;
    ctx.strokeRect(room.x, room.y, room.w, room.h);

    // Room label
    ctx.fillStyle = 'rgba(180,200,255,0.6)';
    ctx.font = 'bold 11px "Orbitron", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(room.label.toUpperCase(), room.x + room.w / 2, room.y + room.h / 2);
  }

  // Corridors
  for (const c of mapDef.corridors) {
    ctx.fillStyle = '#101828';
    ctx.fillRect(c.x, c.y, c.w, c.h);
    ctx.strokeStyle = '#1a3060';
    ctx.lineWidth = 1;
    ctx.strokeRect(c.x, c.y, c.w, c.h);
  }
}

function drawVents(ctx, mapDef) {
  for (const vent of mapDef.vents) {
    ctx.beginPath();
    ctx.roundRect(vent.x - 12, vent.y - 8, 24, 16, 3);
    ctx.fillStyle = '#2a5a3a';
    ctx.fill();
    ctx.strokeStyle = '#3aff6a';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Vent grill lines
    ctx.strokeStyle = '#3aff6a';
    ctx.lineWidth = 1;
    for (let i = -6; i <= 6; i += 4) {
      ctx.beginPath();
      ctx.moveTo(vent.x + i, vent.y - 5);
      ctx.lineTo(vent.x + i, vent.y + 5);
      ctx.stroke();
    }
  }
}

function drawTaskMarkers(ctx, gs) {
  const { mapDef, humanPlayer, players } = gs;
  const isHuman = !humanPlayer.isAI;

  for (const task of mapDef.tasks) {
    const isDone = humanPlayer.completedTasks.includes(task.id);
    const isAssigned = humanPlayer.assignedTasks.includes(task.id);

    if (!isAssigned) continue;

    // Glow pulse
    const pulse = 0.6 + 0.4 * Math.sin(Date.now() / 400);
    ctx.beginPath();
    ctx.arc(task.x, task.y, 10 + pulse * 3, 0, Math.PI * 2);
    ctx.fillStyle = isDone ? 'rgba(60,255,100,0.15)' : 'rgba(255,220,50,0.15)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(task.x, task.y, 8, 0, Math.PI * 2);
    ctx.fillStyle = isDone ? '#3cff64' : '#ffdc32';
    ctx.fill();
    ctx.strokeStyle = isDone ? '#00cc44' : '#cc8800';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Task label on hover proximity
    const dx = task.x - humanPlayer.x;
    const dy = task.y - humanPlayer.y;
    if (Math.sqrt(dx * dx + dy * dy) < 60) {
      ctx.fillStyle = '#fff';
      ctx.font = '10px "Orbitron", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(task.label, task.x, task.y - 12);
    }
  }
}

function drawEmergencyButton(ctx, mapDef) {
  const btn = mapDef.emergencyButton;
  const pulse = 0.5 + 0.5 * Math.sin(Date.now() / 600);
  ctx.beginPath();
  ctx.arc(btn.x, btn.y, 14 + pulse * 2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,50,50,0.15)';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(btn.x, btn.y, 12, 0, Math.PI * 2);
  ctx.fillStyle = '#cc0000';
  ctx.fill();
  ctx.strokeStyle = '#ff6060';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 7px "Orbitron", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', btn.x, btn.y);
}

function drawPlayer(ctx, player, isHuman, gs) {
  const { x, y, color, name, role, facing } = player;
  const r = PLAYER_RADIUS;
  const col = color.hex;
  const darkCol = color.dark;

  // Shadow
  ctx.beginPath();
  ctx.ellipse(x, y + r + 4, r * 0.8, r * 0.25, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fill();

  // Body (suit)
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = darkCol;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Visor
  const visorX = facing === 'left' ? x - r * 0.3 : x + r * 0.1;
  ctx.beginPath();
  ctx.ellipse(visorX, y - r * 0.1, r * 0.55, r * 0.4, facing === 'left' ? -0.3 : 0.3, 0, Math.PI * 2);
  ctx.fillStyle = '#c8eeff';
  ctx.fill();
  ctx.strokeStyle = '#8ac0e0';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Backpack
  const bpX = facing === 'left' ? x + r * 0.5 : x - r * 0.5;
  ctx.beginPath();
  ctx.roundRect(bpX - 4, y - 4, 8, 10, 2);
  ctx.fillStyle = darkCol;
  ctx.fill();

  // Hat
  if (player.hat && player.hat !== 'None') {
    drawHat(ctx, x, y - r, player.hat, col);
  }

  // Outline if human
  if (isHuman) {
    ctx.beginPath();
    ctx.arc(x, y, r + 3, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Impostor red glow (only visible to impostor player)
  if (role === PLAYER_ROLES.IMPOSTOR && gs.humanPlayer.role === PLAYER_ROLES.IMPOSTOR) {
    ctx.beginPath();
    ctx.arc(x, y, r + 5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,50,50,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Name tag
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x - 22, y - r - 22, 44, 14);
  ctx.fillStyle = isHuman ? '#ffdc32' : '#ffffff';
  ctx.font = 'bold 9px "Orbitron", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name.slice(0, 6), x, y - r - 15);
}

function drawHat(ctx, x, y, hat, color) {
  ctx.fillStyle = '#333';
  switch (hat) {
    case 'Top Hat':
      ctx.fillRect(x - 8, y - 18, 16, 12);
      ctx.fillRect(x - 12, y - 6, 24, 4);
      break;
    case 'Baseball Cap':
      ctx.beginPath();
      ctx.arc(x, y - 4, 10, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(x - 2, y - 4, 14, 4);
      break;
    case 'Crown':
      ctx.fillStyle = '#ffd700';
      ctx.beginPath();
      ctx.moveTo(x - 10, y);
      ctx.lineTo(x - 10, y - 12);
      ctx.lineTo(x - 5, y - 8);
      ctx.lineTo(x, y - 14);
      ctx.lineTo(x + 5, y - 8);
      ctx.lineTo(x + 10, y - 12);
      ctx.lineTo(x + 10, y);
      ctx.closePath();
      ctx.fill();
      break;
    case 'Party Hat':
      ctx.fillStyle = '#ff4488';
      ctx.beginPath();
      ctx.moveTo(x, y - 18);
      ctx.lineTo(x - 9, y);
      ctx.lineTo(x + 9, y);
      ctx.closePath();
      ctx.fill();
      break;
    case 'Halo':
      ctx.beginPath();
      ctx.ellipse(x, y - 16, 10, 4, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffd700';
      ctx.lineWidth = 2;
      ctx.stroke();
      break;
    default:
      ctx.beginPath();
      ctx.arc(x, y - 10, 8, Math.PI, 0);
      ctx.fill();
  }
}

function drawBody(ctx, body, color) {
  const { x, y } = body;
  const col = color.hex;

  // Crumpled body
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.PI / 4);

  ctx.beginPath();
  ctx.ellipse(0, 0, BODY_RADIUS * 1.2, BODY_RADIUS * 0.7, 0, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = '#cc0000';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // X eyes
  ctx.restore();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('X', x + 4, y - 4);

  // Blood pool
  ctx.beginPath();
  ctx.ellipse(x + 8, y + 8, 8, 5, 0.5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(180,0,0,0.5)';
  ctx.fill();

  // Report prompt
  const pulse = 0.6 + 0.4 * Math.sin(Date.now() / 300);
  ctx.fillStyle = `rgba(255,80,80,${pulse})`;
  ctx.font = 'bold 9px "Orbitron", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText('REPORT', x, y - 18);
}

function drawVisionOverlay(ctx, canvas, gs, camX, camY) {
  const { humanPlayer, mapDef } = gs;
  if (!humanPlayer.isAlive) return;

  const px = humanPlayer.x - camX;
  const py = humanPlayer.y - camY;
  const visionR = humanPlayer.role === PLAYER_ROLES.IMPOSTOR ? IMPOSTOR_VISION : VISION_RADIUS;

  // Semi-transparent darkness
  ctx.fillStyle = 'rgba(0,0,0,0.72)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Cut out vision circle
  ctx.globalCompositeOperation = 'destination-out';
  const grad = ctx.createRadialGradient(px, py, visionR * 0.7, px, py, visionR);
  grad.addColorStop(0, 'rgba(0,0,0,1)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.beginPath();
  ctx.arc(px, py, visionR, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
}

function drawLightsOut(ctx, canvas, gs, camX, camY) {
  const { humanPlayer } = gs;
  const px = humanPlayer.x - camX;
  const py = humanPlayer.y - camY;
  const smallVision = 80;

  ctx.fillStyle = 'rgba(0,0,0,0.88)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.globalCompositeOperation = 'destination-out';
  const grad = ctx.createRadialGradient(px, py, 10, px, py, smallVision);
  grad.addColorStop(0, 'rgba(0,0,0,1)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.beginPath();
  ctx.arc(px, py, smallVision, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
}

function drawHUD(ctx, canvas, gs) {
  const { humanPlayer, players, taskProgress, activeSabotage, settings } = gs;

  // Task bar (top left)
  const barW = 180;
  const barH = 16;
  const bx = 12, by = 12;
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillRect(bx - 4, by - 4, barW + 8, barH + 24);
  ctx.fillStyle = '#444';
  ctx.fillRect(bx, by + 14, barW, barH);
  const pct = taskProgress.total > 0 ? taskProgress.done / taskProgress.total : 0;
  ctx.fillStyle = humanPlayer.role === PLAYER_ROLES.CREWMATE ? '#3cff64' : '#ff3c3c';
  ctx.fillRect(bx, by + 14, barW * pct, barH);
  ctx.strokeStyle = '#888';
  ctx.lineWidth = 1;
  ctx.strokeRect(bx, by + 14, barW, barH);

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 10px "Orbitron", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`TASKS ${taskProgress.done}/${taskProgress.total}`, bx, by);

  // Role indicator (top right)
  const roleLabel = humanPlayer.role === PLAYER_ROLES.IMPOSTOR ? 'IMPOSTOR' : 'CREWMATE';
  const roleColor = humanPlayer.role === PLAYER_ROLES.IMPOSTOR ? '#ff4444' : '#44ff88';
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillRect(canvas.width - 140, 12, 128, 28);
  ctx.fillStyle = roleColor;
  ctx.font = 'bold 12px "Orbitron", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(roleLabel, canvas.width - 76, 26);

  // Player count
  const alive = players.filter(p => p.isAlive).length;
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillRect(canvas.width - 140, 46, 128, 22);
  ctx.fillStyle = '#aaa';
  ctx.font = '10px "Orbitron", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${alive} ALIVE`, canvas.width - 76, 57);

  // Sabotage alert
  if (activeSabotage) {
    const pulse = 0.7 + 0.3 * Math.sin(Date.now() / 150);
    ctx.fillStyle = `rgba(200,0,0,${pulse})`;
    ctx.fillRect(canvas.width / 2 - 110, 8, 220, 32);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px "Orbitron", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`SABOTAGE: ${activeSabotage.type.toUpperCase()}`, canvas.width / 2, 24);
    if (activeSabotage.type === 'reactor' || activeSabotage.type === 'oxygen') {
      ctx.fillStyle = '#ffcc00';
      ctx.font = '10px "Orbitron", monospace';
      ctx.fillText(`${Math.ceil(gs.sabotageCriticalTimer)}s`, canvas.width / 2, 36);
    }
  }

  // Kill cooldown (impostor)
  if (humanPlayer.role === PLAYER_ROLES.IMPOSTOR && humanPlayer.isAlive) {
    const cd = Math.max(0, humanPlayer.killCooldown);
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(12, canvas.height - 60, 100, 46);
    ctx.fillStyle = cd > 0 ? '#888' : '#ff3c3c';
    ctx.font = 'bold 10px "Orbitron", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('KILL', 62, canvas.height - 46);
    ctx.fillText(cd > 0 ? `${Math.ceil(cd)}s` : 'READY', 62, canvas.height - 28);
  }
}

/** Draw minimap in corner */
export function drawMinimap(ctx, canvas, gs) {
  if (!gs || !gs.mapDef) return;
  const { mapDef, players, humanPlayer } = gs;
  const scale = 0.12;
  const mmW = mapDef.width * scale;
  const mmH = mapDef.height * scale;
  const mmX = canvas.width - mmW - 12;
  const mmY = canvas.height - mmH - 12;

  // Background
  ctx.fillStyle = 'rgba(10,15,30,0.85)';
  ctx.fillRect(mmX - 4, mmY - 4, mmW + 8, mmH + 8);
  ctx.strokeStyle = '#2a4a8a';
  ctx.lineWidth = 1;
  ctx.strokeRect(mmX - 4, mmY - 4, mmW + 8, mmH + 8);

  // Rooms
  for (const room of mapDef.rooms) {
    ctx.fillStyle = room.color;
    ctx.fillRect(mmX + room.x * scale, mmY + room.y * scale, room.w * scale, room.h * scale);
  }

  // Players (dots)
  for (const p of players) {
    if (!p.isAlive) continue;
    const isHuman = p.id === humanPlayer.id;
    // Impostors hidden on minimap unless you're impostor
    if (!isHuman && p.role === PLAYER_ROLES.IMPOSTOR && humanPlayer.role !== PLAYER_ROLES.IMPOSTOR) continue;

    ctx.beginPath();
    ctx.arc(mmX + p.x * scale, mmY + p.y * scale, isHuman ? 4 : 2.5, 0, Math.PI * 2);
    ctx.fillStyle = p.color.hex;
    ctx.fill();
    if (isHuman) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
}

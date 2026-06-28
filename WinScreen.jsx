// ============================================================
// WIN / LOSS SCREEN
// ============================================================

import { useEffect } from 'react';
import { PLAYER_ROLES } from '../game/constants.js';
import { Audio } from '../game/audio.js';

export function WinScreen({ gs, onPlayAgain, onMenu }) {
  const { winner, players, humanPlayer } = gs;
  const isCrewmateWin = winner === 'crewmates';
  const playerWon = (
    (isCrewmateWin && humanPlayer.role === PLAYER_ROLES.CREWMATE) ||
    (!isCrewmateWin && humanPlayer.role === PLAYER_ROLES.IMPOSTOR)
  );

  useEffect(() => {
    if (playerWon) Audio.win();
    else Audio.lose();
  }, [playerWon]);

  const impostors  = players.filter(p => p.role === PLAYER_ROLES.IMPOSTOR);
  const crewmates  = players.filter(p => p.role === PLAYER_ROLES.CREWMATE);

  return (
    <div className={`win-screen ${isCrewmateWin ? 'crew-win' : 'imp-win'}`}>
      <div className="win-content">
        {/* Big result */}
        <div className="win-badge">
          <div className={`win-icon ${isCrewmateWin ? 'crew-icon' : 'imp-icon'}`}>
            <svg width="80" height="100" viewBox="0 0 80 100">
              {isCrewmateWin ? (
                <>
                  <circle cx="40" cy="55" r="30" fill="#3cff64" />
                  <ellipse cx="46" cy="47" rx="15" ry="11" fill="#c8eeff" />
                  <rect x="52" y="42" width="12" height="20" rx="3" fill="#25cc44" />
                  <rect x="26" y="78" width="12" height="16" rx="4" fill="#3cff64" />
                  <rect x="42" y="78" width="12" height="16" rx="4" fill="#3cff64" />
                </>
              ) : (
                <>
                  <circle cx="40" cy="55" r="30" fill="#ff3c3c" />
                  <ellipse cx="46" cy="47" rx="15" ry="11" fill="#ff9090" />
                  <rect x="52" y="42" width="12" height="20" rx="3" fill="#cc0000" />
                  <rect x="26" y="78" width="12" height="16" rx="4" fill="#ff3c3c" />
                  <rect x="42" y="78" width="12" height="16" rx="4" fill="#ff3c3c" />
                  {/* Impostor fang */}
                  <polygon points="38,68 43,68 40,75" fill="#fff" />
                </>
              )}
            </svg>
          </div>
          <h1 className="win-title">
            {isCrewmateWin ? 'CREWMATES WIN' : 'IMPOSTORS WIN'}
          </h1>
          <h2 className="win-subtitle">
            {playerWon ? 'Victory!' : 'Defeat'}
          </h2>
        </div>

        {/* Reveal impostors */}
        <div className="reveal-section">
          <h3 className="reveal-title">Impostors were:</h3>
          <div className="reveal-players">
            {impostors.map(p => (
              <div key={p.id} className="reveal-player">
                <div className="reveal-avatar" style={{ backgroundColor: p.color.hex }}>
                  <div className="avatar-visor red-visor" />
                </div>
                <span style={{ color: p.color.hex }}>{p.name}</span>
                {p.id === humanPlayer.id && <span className="you-tag">(You)</span>}
              </div>
            ))}
          </div>
        </div>

        {/* Stats */}
        <div className="stats-row">
          <div className="stat-item">
            <span className="stat-val">{crewmates.filter(p => p.isAlive).length}/{crewmates.length}</span>
            <span className="stat-label">Crewmates Survived</span>
          </div>
          <div className="stat-item">
            <span className="stat-val">
              {crewmates.reduce((s, p) => s + p.completedTasks.length, 0)}/
              {crewmates.reduce((s, p) => s + p.assignedTasks.length, 0)}
            </span>
            <span className="stat-label">Tasks Completed</span>
          </div>
        </div>

        {/* Buttons */}
        <div className="win-btns">
          <button className="menu-btn primary" onClick={() => { Audio.click(); onPlayAgain(); }}>
            PLAY AGAIN
          </button>
          <button className="menu-btn" onClick={() => { Audio.click(); onMenu(); }}>
            MAIN MENU
          </button>
        </div>
      </div>
    </div>
  );
}

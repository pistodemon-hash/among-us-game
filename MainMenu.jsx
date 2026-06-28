// ============================================================
// MAIN MENU — title screen
// ============================================================

import { Audio } from '../game/audio.js';

export function MainMenu({ onPlay, onSettings, onCustomize }) {
  const handleBtn = (cb) => {
    Audio.resume();
    Audio.click();
    cb();
  };

  return (
    <div className="menu-screen">
      <div className="menu-stars" aria-hidden="true">
        {Array.from({ length: 60 }).map((_, i) => (
          <div
            key={i}
            className="star"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              width: `${1 + Math.random() * 2}px`,
              height: `${1 + Math.random() * 2}px`,
              animationDelay: `${Math.random() * 3}s`,
              animationDuration: `${2 + Math.random() * 3}s`,
            }}
          />
        ))}
      </div>

      <div className="menu-content">
        <div className="game-logo">
          <div className="logo-crewmate" aria-hidden="true">
            <div className="crewmate-body" />
            <div className="crewmate-visor" />
            <div className="crewmate-pack" />
          </div>
          <div className="logo-text">
            <h1 className="game-title">AMONG</h1>
            <h1 className="game-title accent">US</h1>
            <span className="game-subtitle">SOLO MISSION</span>
          </div>
          <div className="logo-crewmate impostor-red" aria-hidden="true">
            <div className="crewmate-body" />
            <div className="crewmate-visor red-visor" />
            <div className="crewmate-pack" />
          </div>
        </div>

        <nav className="menu-nav">
          <button className="menu-btn primary" onClick={() => handleBtn(onPlay)}>
            PLAY
          </button>
          <button className="menu-btn" onClick={() => handleBtn(onCustomize)}>
            CUSTOMIZE
          </button>
          <button className="menu-btn" onClick={() => handleBtn(onSettings)}>
            SETTINGS
          </button>
        </nav>

        <p className="menu-footer">
          Single Player &bull; AI Crewmates &bull; Full Social Deduction
        </p>
      </div>
    </div>
  );
}

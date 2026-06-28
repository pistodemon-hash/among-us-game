// ============================================================
// APP — Top-level router between game screens
// ============================================================

import { useState, useCallback } from 'react';
import './App.css';

import { GAME_STATES } from './game/constants.js';
import {
  createGameState,
  loadSettings,
  saveSettings,
  loadCustomization,
  saveCustomization,
} from './game/gameState.js';

import { MainMenu }      from './components/MainMenu.jsx';
import { SettingsMenu }  from './components/SettingsMenu.jsx';
import { CustomizeScreen } from './components/Customize.jsx';
import { GameCanvas }    from './components/GameCanvas.jsx';
import { MeetingScreen } from './components/MeetingScreen.jsx';
import { WinScreen }     from './components/WinScreen.jsx';

export default function App() {
  const [screen, setScreen]           = useState(GAME_STATES.MENU);
  const [settings, setSettings]       = useState(loadSettings);
  const [customization, setCustom]    = useState(loadCustomization);
  const [gs, setGs]                   = useState(null);
  // tick forces re-render without creating a new gs object
  const [tick, setTick]               = useState(0);

  const forceUpdate = useCallback(() => setTick(t => t + 1), []);

  // ── Screen transitions ────────────────────────────────────

  const goMenu = () => setScreen(GAME_STATES.MENU);

  const goSettings = () => setScreen(GAME_STATES.SETTINGS);

  const goCustomize = () => setScreen(GAME_STATES.CUSTOMIZE);

  const startGame = () => {
    const gameState = createGameState(settings, customization);
    setGs(gameState);
    setScreen(GAME_STATES.PLAYING);
  };

  const handleSettingsChange = (newSettings) => {
    setSettings(newSettings);
    saveSettings(newSettings);
  };

  const handleCustomChange = (newCustom) => {
    setCustom(newCustom);
    saveCustomization(newCustom);
  };

  const handleMeeting = useCallback(() => {
    setScreen(GAME_STATES.MEETING);
    forceUpdate();
  }, [forceUpdate]);

  const handleWin = useCallback(() => {
    setScreen(GAME_STATES.WIN);
    forceUpdate();
  }, [forceUpdate]);

  const handleMeetingUpdate = useCallback(() => {
    forceUpdate();
    // Check if meeting ended → return to game
    if (gs && gs.phase === 'playing') {
      setScreen(GAME_STATES.PLAYING);
    }
  }, [gs, forceUpdate]);

  // Keep meeting screen synced with gs.phase transitions
  if (screen === GAME_STATES.MEETING && gs && gs.phase === 'playing') {
    setScreen(GAME_STATES.PLAYING);
  }

  // ── Render ────────────────────────────────────────────────
  return (
    <div className="app-root">
      {screen === GAME_STATES.MENU && (
        <MainMenu
          onPlay={startGame}
          onSettings={goSettings}
          onCustomize={goCustomize}
        />
      )}

      {screen === GAME_STATES.SETTINGS && (
        <SettingsMenu
          settings={settings}
          onChange={handleSettingsChange}
          onBack={goMenu}
        />
      )}

      {screen === GAME_STATES.CUSTOMIZE && (
        <CustomizeScreen
          customization={customization}
          onChange={handleCustomChange}
          onBack={goMenu}
        />
      )}

      {screen === GAME_STATES.PLAYING && gs && (
        <GameCanvas
          key={gs.elapsed === 0 ? 'new' : 'game'}
          gs={gs}
          onMeeting={handleMeeting}
          onWin={handleWin}
          onUpdate={forceUpdate}
        />
      )}

      {screen === GAME_STATES.MEETING && gs && (
        <>
          {/* Keep game canvas behind meeting */}
          <div className="game-behind">
            <GameCanvas
              gs={gs}
              onMeeting={() => {}}
              onWin={handleWin}
              onUpdate={forceUpdate}
            />
          </div>
          <MeetingScreen
            gs={gs}
            onUpdate={handleMeetingUpdate}
          />
        </>
      )}

      {screen === GAME_STATES.WIN && gs && (
        <WinScreen
          gs={gs}
          onPlayAgain={startGame}
          onMenu={goMenu}
        />
      )}
    </div>
  );
}

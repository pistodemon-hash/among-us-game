// ============================================================
// SETTINGS MENU
// ============================================================

import { MAPS } from '../game/constants.js';
import { Audio } from '../game/audio.js';

function Row({ label, children }) {
  return (
    <div className="setting-row">
      <span className="setting-label">{label}</span>
      <div className="setting-control">{children}</div>
    </div>
  );
}

function Slider({ value, min, max, step = 1, onChange, format }) {
  return (
    <label className="slider-wrap">
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
      />
      <span className="slider-val">{format ? format(value) : value}</span>
    </label>
  );
}

function Select({ value, options, onChange }) {
  return (
    <select
      className="setting-select"
      value={value}
      onChange={e => onChange(e.target.value)}
    >
      {options.map(o => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}

function Toggle({ value, onChange }) {
  return (
    <button
      className={`toggle-btn ${value ? 'on' : 'off'}`}
      onClick={() => { Audio.click(); onChange(!value); }}
    >
      {value ? 'ON' : 'OFF'}
    </button>
  );
}

export function SettingsMenu({ settings, onChange, onBack }) {
  const set = (key, val) => {
    Audio.click();
    onChange({ ...settings, [key]: val });
  };

  return (
    <div className="overlay-screen">
      <div className="panel settings-panel">
        <h2 className="panel-title">SETTINGS</h2>

        <div className="settings-grid">
          <section className="settings-section">
            <h3 className="section-title">Players</h3>
            <Row label="Total Players">
              <Slider value={settings.totalPlayers} min={4} max={15} onChange={v => set('totalPlayers', v)} />
            </Row>
            <Row label="Impostors">
              <Slider value={settings.impostorCount} min={1} max={3} onChange={v => set('impostorCount', v)} />
            </Row>
            <Row label="Your Role">
              <Select
                value={settings.playerRole}
                options={[
                  { value: 'random',   label: 'Random' },
                  { value: 'crewmate', label: 'Always Crewmate' },
                  { value: 'impostor', label: 'Always Impostor' },
                ]}
                onChange={v => set('playerRole', v)}
              />
            </Row>
            <Row label="Map">
              <Select
                value={settings.map}
                options={Object.entries(MAPS).map(([id, m]) => ({ value: id, label: m.name }))}
                onChange={v => set('map', v)}
              />
            </Row>
          </section>

          <section className="settings-section">
            <h3 className="section-title">Movement</h3>
            <Row label="Player Speed">
              <Slider value={settings.playerSpeed} min={50} max={200} step={10}
                      onChange={v => set('playerSpeed', v)} format={v => `${v}%`} />
            </Row>
            <Row label="AI Speed">
              <Slider value={settings.aiSpeed} min={50} max={200} step={10}
                      onChange={v => set('aiSpeed', v)} format={v => `${v}%`} />
            </Row>
          </section>

          <section className="settings-section">
            <h3 className="section-title">Combat</h3>
            <Row label="Kill Cooldown">
              <Slider value={settings.killCooldown} min={10} max={60} step={5}
                      onChange={v => set('killCooldown', v)} format={v => `${v}s`} />
            </Row>
            <Row label="Kill Distance">
              <Slider value={settings.killDistance} min={1} max={3}
                      onChange={v => set('killDistance', v)} />
            </Row>
            <Row label="Vision">
              <Slider value={settings.visionMultiplier} min={0.5} max={3} step={0.25}
                      onChange={v => set('visionMultiplier', v)} format={v => `${v}x`} />
            </Row>
          </section>

          <section className="settings-section">
            <h3 className="section-title">Meetings</h3>
            <Row label="Emergency Meetings">
              <Slider value={settings.emergencyMeetings} min={0} max={9}
                      onChange={v => set('emergencyMeetings', v)} />
            </Row>
            <Row label="Emergency Cooldown">
              <Slider value={settings.emergencyCooldown} min={0} max={60} step={5}
                      onChange={v => set('emergencyCooldown', v)} format={v => `${v}s`} />
            </Row>
            <Row label="Discussion Time">
              <Slider value={settings.discussionTime} min={15} max={120} step={5}
                      onChange={v => set('discussionTime', v)} format={v => `${v}s`} />
            </Row>
            <Row label="Voting Time">
              <Slider value={settings.votingTime} min={15} max={300} step={15}
                      onChange={v => set('votingTime', v)} format={v => `${v}s`} />
            </Row>
            <Row label="Anonymous Voting">
              <Toggle value={settings.anonymousVoting} onChange={v => set('anonymousVoting', v)} />
            </Row>
            <Row label="Confirm Ejects">
              <Toggle value={settings.confirmEjects} onChange={v => set('confirmEjects', v)} />
            </Row>
          </section>

          <section className="settings-section">
            <h3 className="section-title">Tasks</h3>
            <Row label="Common Tasks">
              <Slider value={settings.commonTasks} min={0} max={4}
                      onChange={v => set('commonTasks', v)} />
            </Row>
            <Row label="Short Tasks">
              <Slider value={settings.shortTasks} min={0} max={5}
                      onChange={v => set('shortTasks', v)} />
            </Row>
            <Row label="Long Tasks">
              <Slider value={settings.longTasks} min={0} max={3}
                      onChange={v => set('longTasks', v)} />
            </Row>
          </section>
        </div>

        <button className="menu-btn back-btn" onClick={() => { Audio.click(); onBack(); }}>
          BACK
        </button>
      </div>
    </div>
  );
}

// ============================================================
// CHARACTER CUSTOMIZATION SCREEN
// ============================================================

import { PLAYER_COLORS, HATS, SKINS, PETS } from '../game/constants.js';
import { Audio } from '../game/audio.js';

function ColorSwatch({ color, selected, onSelect }) {
  return (
    <button
      className={`color-swatch ${selected ? 'selected' : ''}`}
      style={{ backgroundColor: color.hex, borderColor: selected ? '#fff' : color.dark }}
      onClick={() => { Audio.click(); onSelect(color); }}
      title={color.name}
    />
  );
}

function OptionPicker({ label, options, value, onChange }) {
  return (
    <div className="option-picker">
      <span className="picker-label">{label}</span>
      <div className="picker-scroll">
        {options.map(opt => (
          <button
            key={opt}
            className={`picker-item ${value === opt ? 'selected' : ''}`}
            onClick={() => { Audio.click(); onChange(opt); }}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

function CrewmatePreview({ customization }) {
  const { color, hat } = customization;
  return (
    <div className="preview-wrap">
      <svg width="120" height="140" viewBox="0 0 120 140">
        {/* Shadow */}
        <ellipse cx="60" cy="128" rx="28" ry="8" fill="rgba(0,0,0,0.3)" />
        {/* Body */}
        <circle cx="60" cy="85" r="35" fill={color.hex} stroke={color.dark} strokeWidth="3" />
        {/* Backpack */}
        <rect x="78" y="72" width="16" height="24" rx="3" fill={color.dark} />
        {/* Visor */}
        <ellipse cx="66" cy="76" rx="18" ry="14" fill="#c8eeff" stroke="#8ac0e0" strokeWidth="1.5" />
        {/* Legs */}
        <rect x="42" y="112" width="16" height="20" rx="4" fill={color.hex} stroke={color.dark} strokeWidth="2" />
        <rect x="62" y="112" width="16" height="20" rx="4" fill={color.hex} stroke={color.dark} strokeWidth="2" />
        {/* Hat preview */}
        {hat === 'Top Hat' && <>
          <rect x="44" y="48" width="32" height="24" rx="2" fill="#222" />
          <rect x="36" y="70" width="48" height="8" rx="2" fill="#222" />
        </>}
        {hat === 'Crown' && <>
          <polygon points="44,70 48,50 60,62 72,50 76,70" fill="#ffd700" />
        </>}
        {hat === 'Baseball Cap' && <>
          <path d="M42 70 Q60 50 78 70 Z" fill="#cc2222" />
          <rect x="72" y="68" width="20" height="6" rx="3" fill="#cc2222" />
        </>}
        {hat === 'Party Hat' && <>
          <polygon points="60,40 44,72 76,72" fill="#ff4488" />
          <line x1="60" y1="40" x2="60" y2="34" stroke="#ffcc00" strokeWidth="2" />
          <circle cx="60" cy="32" r="4" fill="#ffcc00" />
        </>}
        {hat === 'Halo' && <>
          <ellipse cx="60" cy="46" rx="22" ry="7" fill="none" stroke="#ffd700" strokeWidth="4" />
        </>}
        {hat !== 'None' && !['Top Hat','Crown','Baseball Cap','Party Hat','Halo'].includes(hat) && <>
          <ellipse cx="60" cy="56" rx="22" ry="10" fill={color.dark} />
        </>}
      </svg>
      <p className="preview-color-name">{color.name}</p>
    </div>
  );
}

export function CustomizeScreen({ customization, onChange, onBack }) {
  const set = (key, val) => onChange({ ...customization, [key]: val });

  const selectColor = (color) => {
    const colorIndex = PLAYER_COLORS.findIndex(c => c.name === color.name);
    set('colorIndex', colorIndex);
    set('color', color);
  };

  return (
    <div className="overlay-screen">
      <div className="panel customize-panel">
        <h2 className="panel-title">CUSTOMIZE</h2>

        <div className="customize-layout">
          {/* Preview */}
          <div className="preview-col">
            <CrewmatePreview customization={customization} />
            <div className="name-input-wrap">
              <label className="setting-label">Name</label>
              <input
                className="name-input"
                type="text"
                maxLength={12}
                value={customization.name}
                onChange={e => set('name', e.target.value)}
                placeholder="Enter name..."
              />
            </div>
          </div>

          {/* Controls */}
          <div className="customize-controls">
            {/* Color grid */}
            <div className="color-section">
              <span className="setting-label">Color</span>
              <div className="color-grid">
                {PLAYER_COLORS.map((col, i) => (
                  <ColorSwatch
                    key={col.name}
                    color={col}
                    selected={customization.colorIndex === i}
                    onSelect={selectColor}
                  />
                ))}
              </div>
            </div>

            <OptionPicker
              label="Hat"
              options={HATS}
              value={customization.hat}
              onChange={v => set('hat', v)}
            />
            <OptionPicker
              label="Skin"
              options={SKINS}
              value={customization.skin}
              onChange={v => set('skin', v)}
            />
            <OptionPicker
              label="Pet"
              options={PETS}
              value={customization.pet}
              onChange={v => set('pet', v)}
            />
          </div>
        </div>

        <button className="menu-btn back-btn" onClick={() => { Audio.click(); onBack(); }}>
          SAVE &amp; BACK
        </button>
      </div>
    </div>
  );
}

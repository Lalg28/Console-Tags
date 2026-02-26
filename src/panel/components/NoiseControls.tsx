import { useCallback, useState, useEffect, useRef } from 'react';
import type { NoiseSettings } from '../hooks/useNoiseReduction';
import type { LogLevel } from '../lib/messageTypes';

interface NoiseControlsProps {
  settings: NoiseSettings;
  onChange: (settings: NoiseSettings) => void;
}

const MIN_LEVELS: { value: LogLevel | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'debug', label: 'Debug+' },
  { value: 'log', label: 'Log+' },
  { value: 'info', label: 'Info+' },
  { value: 'warn', label: 'Warn+' },
  { value: 'error', label: 'Error' },
];

export function NoiseControls({ settings, onChange }: NoiseControlsProps) {
  const [expanded, setExpanded] = useState(false);
  const [muteInput, setMuteInput] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!expanded) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setExpanded(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [expanded]);

  const toggleField = useCallback(
    (field: 'collapseRepeats' | 'hideThirdParty') => {
      onChange({ ...settings, [field]: !settings[field] });
    },
    [settings, onChange]
  );

  const addMutePattern = useCallback(() => {
    const pattern = muteInput.trim();
    if (!pattern) return;
    // Validate regex
    try {
      new RegExp(pattern);
    } catch {
      return;
    }
    onChange({ ...settings, mutePatterns: [...settings.mutePatterns, pattern] });
    setMuteInput('');
  }, [muteInput, settings, onChange]);

  const removeMutePattern = useCallback(
    (index: number) => {
      const next = settings.mutePatterns.filter((_, i) => i !== index);
      onChange({ ...settings, mutePatterns: next });
    },
    [settings, onChange]
  );

  return (
    <div className="noise-controls" ref={ref}>
      <button className="btn btn-icon" onClick={() => setExpanded(!expanded)} title="Noise reduction">
        🔇
      </button>
      {expanded && (
        <div className="noise-dropdown">
          <label className="noise-option">
            <input
              type="checkbox"
              checked={settings.collapseRepeats}
              onChange={() => toggleField('collapseRepeats')}
            />
            Collapse repeated messages
          </label>
          <label className="noise-option">
            <input
              type="checkbox"
              checked={settings.hideThirdParty}
              onChange={() => toggleField('hideThirdParty')}
            />
            Hide third-party logs
          </label>
          <div className="noise-option">
            <label>Minimum level:</label>
            <select
              value={settings.minLevel}
              onChange={(e) =>
                onChange({ ...settings, minLevel: e.target.value as LogLevel | 'all' })
              }
            >
              {MIN_LEVELS.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>
          <div className="noise-mute-section">
            <label>Mute patterns (regex):</label>
            {settings.mutePatterns.map((p, i) => (
              <div key={i} className="mute-pattern">
                <code>{p}</code>
                <button className="btn btn-xs" onClick={() => removeMutePattern(i)}>
                  ✕
                </button>
              </div>
            ))}
            <div className="mute-add">
              <input
                type="text"
                value={muteInput}
                onChange={(e) => setMuteInput(e.target.value)}
                placeholder="e.g. webpack|HMR"
                onKeyDown={(e) => e.key === 'Enter' && addMutePattern()}
              />
              <button className="btn btn-xs" onClick={addMutePattern}>
                +
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

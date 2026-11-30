import type { Settings } from "../hooks/useSettings";

interface Props {
  open: boolean;
  settings: Settings;
  toggle: (k: keyof Settings) => void;
  onClose: () => void;
}

const ITEMS: Array<{ key: keyof Settings; on: string; off: string }> = [
  { key: "huntDelay", on: "Page hunt: authentic rolling header", off: "Page hunt: instant jump" },
  { key: "crt", on: "Display: CRT scanlines and curvature", off: "Display: crisp flat pixels" },
  { key: "autoRotate", on: "Subpages: auto-rotate every 12s", off: "Subpages: manual only" },
];

export function SettingsPanel({ open, settings, toggle, onClose }: Props) {
  if (!open) return null;
  return (
    <div className="settings" role="dialog" aria-label="Settings">
      <div className="settings-title">
        <span>SETTINGS</span>
        <button type="button" onClick={onClose} aria-label="Close settings">
          ×
        </button>
      </div>
      {ITEMS.map((it) => (
        <label key={it.key} className="settings-item">
          <input type="checkbox" checked={settings[it.key]} onChange={() => toggle(it.key)} />
          <span>{settings[it.key] ? it.on : it.off}</span>
        </label>
      ))}
      <p className="settings-note">Saved on this device.</p>
    </div>
  );
}

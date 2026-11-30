import { useCallback, useEffect, useState } from "react";

export interface Settings {
  /** Authentic rolling page hunt (~1-2 s) instead of an instant jump. */
  huntDelay: boolean;
  /** CRT scanlines, glow and curvature instead of flat pixels. */
  crt: boolean;
  /** Cycle multi-part pages every 12 seconds. */
  autoRotate: boolean;
}

const KEY = "page40.settings.v1";
const DEFAULTS: Settings = { huntDelay: true, crt: true, autoRotate: true };

function load(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULTS;
    const v = JSON.parse(raw) as Partial<Settings>;
    return {
      huntDelay: typeof v.huntDelay === "boolean" ? v.huntDelay : DEFAULTS.huntDelay,
      crt: typeof v.crt === "boolean" ? v.crt : DEFAULTS.crt,
      autoRotate: typeof v.autoRotate === "boolean" ? v.autoRotate : DEFAULTS.autoRotate,
    };
  } catch {
    return DEFAULTS;
  }
}

export function useSettings() {
  const [settings, setSettings] = useState<Settings>(load);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(settings));
    } catch {
      /* private mode: settings just won't persist */
    }
  }, [settings]);
  const toggle = useCallback((k: keyof Settings) => setSettings((s) => ({ ...s, [k]: !s[k] })), []);
  return { settings, toggle };
}

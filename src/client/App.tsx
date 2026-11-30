import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Page, Row } from "../shared/types";
import { MAX_PAGE, MIN_PAGE } from "../shared/types";
import { Screen } from "./components/Screen";
import { Remote } from "./components/Remote";
import { SettingsPanel } from "./components/SettingsPanel";
import { useBundle } from "./hooks/useBundle";
import { useClock } from "./hooks/useClock";
import { useCellSize } from "./hooks/useFitScale";
import { useSettings } from "./hooks/useSettings";
import { headerRow, loadingRows, notFoundRows } from "./screenRows";

const ROTATE_MS = 12_000;

function pageFromHash(): number {
  const n = Number(window.location.hash.replace(/^#\/?/, ""));
  return Number.isInteger(n) && n >= MIN_PAGE && n <= MAX_PAGE ? n : 100;
}

export function App() {
  const bundleState = useBundle();
  const clock = useClock();
  const { settings, toggle } = useSettings();

  const [page, setPage] = useState<number>(pageFromHash);
  const [sub, setSub] = useState(0);
  const [buffer, setBuffer] = useState(""); // digits typed so far
  const [hunt, setHunt] = useState<{ target: number; counter: number } | null>(null);
  const [paused, setPaused] = useState(false);
  const [remoteOpen, setRemoteOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const huntTimer = useRef<number | undefined>(undefined);
  const typed = useRef("");

  const pages = bundleState.status === "ready" ? bundleState.bundle.pages : undefined;
  const current: Page | undefined = pages?.[String(page)];
  const subCount = current?.subpages.length ?? 1;

  // Land on a page: reset subpage and URL.
  const land = useCallback((n: number) => {
    setPage(n);
    setSub(0);
    setHunt(null);
    setBuffer("");
    typed.current = "";
    if (window.location.hash !== `#${n}`) window.history.replaceState(null, "", `#${n}`);
  }, []);

  const goTo = useCallback(
    (n: number) => {
      if (n < MIN_PAGE || n > MAX_PAGE) return;
      window.clearInterval(huntTimer.current);
      if (!settings.huntDelay) {
        land(n);
        return;
      }
      // Authentic hunt: the header counter rolls through the magazine for ~1-2 s.
      const mag = Math.floor(n / 100) * 100;
      const duration = 1000 + Math.random() * 800;
      const start = performance.now();
      let step = Math.floor(Math.random() * 100);
      setBuffer(String(n));
      setHunt({ target: n, counter: mag + step });
      huntTimer.current = window.setInterval(() => {
        if (performance.now() - start >= duration) {
          window.clearInterval(huntTimer.current);
          land(n);
          return;
        }
        step = (step + 1) % 100;
        setHunt({ target: n, counter: mag + step });
      }, 45);
    },
    [land, settings.huntDelay],
  );

  useEffect(() => () => window.clearInterval(huntTimer.current), []);

  useEffect(() => {
    const onHash = () => goTo(pageFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [goTo]);

  const typeDigit = useCallback(
    (d: string) => {
      const base = typed.current.length >= 3 || hunt ? "" : typed.current;
      if (base === "" && (d === "0" || d === "9")) return; // magazines are 1-8
      if (hunt) {
        window.clearInterval(huntTimer.current);
        setHunt(null);
      }
      const next = base + d;
      typed.current = next.length === 3 ? "" : next;
      setBuffer(next);
      if (next.length === 3) goTo(Number(next));
    },
    [goTo, hunt],
  );

  const fastext = useCallback(
    (i: number) => {
      const link = current?.fastext[i];
      if (link) goTo(link.page);
    },
    [current, goTo],
  );

  const step = useCallback(
    (dir: -1 | 1) => setSub((s) => (subCount > 1 ? (s + dir + subCount) % subCount : 0)),
    [subCount],
  );

  // Auto-rotate subpages.
  useEffect(() => {
    if (!settings.autoRotate || paused || subCount < 2 || hunt) return;
    const id = window.setTimeout(() => setSub((s) => (s + 1) % subCount), ROTATE_MS);
    return () => window.clearTimeout(id);
  }, [settings.autoRotate, paused, subCount, sub, hunt, page]);

  // Keyboard controller.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t?.isContentEditable || t?.tagName === "TEXTAREA" || (t?.tagName === "INPUT" && (t as HTMLInputElement).type !== "checkbox")) return;
      if (t?.tagName === "BUTTON" && (e.key === " " || e.key === "Enter")) return; // let focused buttons activate
      const k = e.key;
      if (/^[0-9]$/.test(k)) typeDigit(k);
      else if (k === "r" || k === "R") fastext(0);
      else if (k === "g" || k === "G") fastext(1);
      else if (k === "y" || k === "Y") fastext(2);
      else if (k === "c" || k === "C") fastext(3);
      else if (k === "ArrowLeft") step(-1);
      else if (k === "ArrowRight") step(1);
      else if (k === "p" || k === "P" || k === " ") setPaused((v) => !v);
      else if (k === "Backspace") {
        typed.current = "";
        setBuffer("");
      }
      else if (k === "i" || k === "I") goTo(100);
      else if (k === "k" || k === "K") setRemoteOpen((v) => !v);
      else if (k === "s" || k === "S") setSettingsOpen((v) => !v);
      else if (k === "Escape") {
        setRemoteOpen(false);
        setSettingsOpen(false);
      } else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [typeDigit, fastext, step, goTo]);

  const tvRef = useRef<HTMLDivElement>(null);
  const cell = useCellSize(tvRef);

  const shownBuffer = hunt ? String(hunt.target) : buffer || String(page);
  const counter = hunt ? String(hunt.counter) : String(page);
  const header = headerRow(shownBuffer, counter, clock, !!hunt);

  const rows: Row[] = useMemo(() => {
    if (bundleState.status === "loading") return loadingRows("Searching for PAGE40...");
    if (bundleState.status === "error") return loadingRows(`No signal (${bundleState.error}). Retrying.`);
    if (!current) return notFoundRows(page);
    return current.subpages[Math.min(sub, current.subpages.length - 1)]?.rows ?? [];
  }, [bundleState, current, page, sub]);

  return (
    <div className="stage">
      <div className="tv-frame" ref={tvRef}>
        <div
          className={`tv${settings.crt ? " crt" : " flat"}`}
          style={{ ["--cell-w" as string]: `${cell.w}px`, ["--cell-h" as string]: `${cell.h}px` }}
        >
          <Screen header={header} rows={rows} fastext={current?.fastext} onPage={goTo} />
        </div>
      </div>
      <nav className="toolbar" aria-label="Controls">
        <button type="button" onClick={() => setRemoteOpen((v) => !v)} aria-pressed={remoteOpen}>
          Remote
        </button>
        <button type="button" onClick={() => setPaused((v) => !v)} aria-pressed={paused} disabled={subCount < 2}>
          {paused ? "Resume" : "Pause"} {subCount > 1 ? `${sub + 1}/${subCount}` : ""}
        </button>
        <button type="button" onClick={() => setSettingsOpen((v) => !v)} aria-pressed={settingsOpen}>
          Settings
        </button>
      </nav>
      <Remote
        open={remoteOpen}
        paused={paused}
        onDigit={typeDigit}
        onFastext={fastext}
        onStep={step}
        onPause={() => setPaused((v) => !v)}
        onIndex={() => goTo(100)}
        onClose={() => setRemoteOpen(false)}
      />
      <SettingsPanel open={settingsOpen} settings={settings} toggle={toggle} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}

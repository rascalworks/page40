interface RemoteProps {
  open: boolean;
  paused: boolean;
  onDigit: (d: string) => void;
  onFastext: (i: number) => void;
  onStep: (dir: -1 | 1) => void;
  onPause: () => void;
  onIndex: () => void;
  onClose: () => void;
}

const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];
const FAST = [
  { cls: "red", label: "Red" },
  { cls: "green", label: "Green" },
  { cls: "yellow", label: "Yellow" },
  { cls: "cyan", label: "Cyan" },
];

/** On-screen retro remote: keypad, fastext keys, subpage and hold controls. */
export function Remote(p: RemoteProps) {
  return (
    <aside className={`remote${p.open ? " open" : ""}`} aria-hidden={!p.open} aria-label="Remote control">
      <div className="remote-top">
        <span className="remote-brand">PAGE40</span>
        <button type="button" className="remote-close" onClick={p.onClose} aria-label="Close remote">
          ×
        </button>
      </div>
      <div className="remote-keys">
        {DIGITS.map((d) => (
          <button key={d} type="button" className={`rkey${d === "0" ? " zero" : ""}`} onClick={() => p.onDigit(d)}>
            {d}
          </button>
        ))}
      </div>
      <div className="remote-fast">
        {FAST.map((f, i) => (
          <button key={f.cls} type="button" className={`fkey ${f.cls}`} onClick={() => p.onFastext(i)} aria-label={`${f.label} fastext`} />
        ))}
      </div>
      <div className="remote-row">
        <button type="button" className="rkey wide" onClick={() => p.onStep(-1)} aria-label="Previous subpage">
          ◀
        </button>
        <button type="button" className="rkey wide" onClick={p.onPause} aria-label={p.paused ? "Resume rotation" : "Pause rotation"}>
          {p.paused ? "▶" : "❚❚"}
        </button>
        <button type="button" className="rkey wide" onClick={() => p.onStep(1)} aria-label="Next subpage">
          ▶
        </button>
      </div>
      <div className="remote-row">
        <button type="button" className="rkey wide text" onClick={p.onIndex}>
          INDEX
        </button>
      </div>
    </aside>
  );
}

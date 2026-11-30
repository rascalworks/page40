import { useEffect, useState } from "react";

const fmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

/** "DD MMM HH:MM:SS" in UK time, e.g. "29 Nov 15:04:05". Always 15 cells. */
export function ukClock(d: Date): string {
  const p = Object.fromEntries(fmt.formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.day} ${String(p.month).slice(0, 3)} ${p.hour}:${p.minute}:${p.second}`;
}

export function useClock(): string {
  const [now, setNow] = useState(() => ukClock(new Date()));
  useEffect(() => {
    let timer: number;
    const tick = () => {
      setNow(ukClock(new Date()));
      // Align to the next whole second so the seconds digit changes on time.
      timer = window.setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
    };
    tick();
    return () => window.clearTimeout(timer);
  }, []);
  return now;
}

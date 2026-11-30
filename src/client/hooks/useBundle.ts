import { useEffect, useState } from "react";
import type { Bundle } from "../../shared/types";

const REFRESH_MS = 5 * 60 * 1000;

export type BundleState =
  | { status: "loading" }
  | { status: "ready"; bundle: Bundle; source: string }
  | { status: "error"; error: string };

/**
 * Fetch the whole catalogue once (same-origin /api/bundle), then quietly re-fetch every
 * five minutes. Page flips never touch the network.
 */
export function useBundle(): BundleState {
  const [state, setState] = useState<BundleState>({ status: "loading" });
  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch("/api/bundle", { headers: { accept: "application/json" } });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const bundle = (await res.json()) as Bundle;
        if (!bundle?.pages) throw new Error("bad bundle");
        if (alive) setState({ status: "ready", bundle, source: res.headers.get("x-page40-source") ?? bundle.meta.source });
      } catch (e) {
        if (alive) setState((s) => (s.status === "ready" ? s : { status: "error", error: e instanceof Error ? e.message : String(e) }));
      }
    };
    void load();
    const id = window.setInterval(load, REFRESH_MS);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, []);
  return state;
}

import { useEffect, useRef, useState } from "react";
import { defaults } from "./catalog";
export async function call(op, body = {}) {
  const response = await fetch("/api/social", {
    method: "POST",
    headers: { "content-type": "application/json", "x-kino": "1" },
    body: JSON.stringify({ ...body, op }),
    signal: AbortSignal.timeout(12000),
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error || "Connection failed");
  return result;
}
function local() {
  try {
    return {
      prefs: {
        ...defaults,
        ...JSON.parse(localStorage.getItem("Kinofinder_preferences")),
      },
      list: JSON.parse(localStorage.getItem("kino-list")) || {},
    };
  } catch {
    return { prefs: defaults, list: {} };
  }
}
export function useProfile() {
  const [ready, finish] = useState(false);
  const [user, set] = useState(local),
    [name, identify] = useState(""),
    [error, warn] = useState(""),
    [saving, save] = useState(false);
  const state = useRef({
    version: "",
    queue: Promise.resolve(),
    pending: 0,
    failed: false,
  });
  useEffect(() => {
    let alive = true;
    const sync = async () => {
      const s = state.current;
      if (s.pending || s.failed) return;
      const marker = s.queue;
      try {
        const data = await call("me");
        if (!alive || marker !== s.queue || s.pending) return;
        const version = data.name ? data.name + ":" + data.rev : "guest";
        if (version !== s.version) {
          s.version = version;
          identify(data.name || "");
          set(
            data.name
              ? {
                  prefs: { ...defaults, ...data.profile.prefs },
                  list: data.profile.list || {},
                }
              : local(),
          );
        }
        warn("");
      } catch {
        if (alive) warn("Account server unavailable. Check your connection.");
      } finally {
        if (alive) finish(true);
      }
    };
    sync();
    const timer = setInterval(sync, 4000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);
  function update(patch) {
    const next = { ...user, ...patch };
    set(next);
    if (!name) {
      try {
        localStorage.setItem(
          "Kinofinder_preferences",
          JSON.stringify(next.prefs),
        );
        localStorage.setItem("kino-list", JSON.stringify(next.list));
      } catch {
        warn("Storage full. Changes are temporary.");
      }
      return;
    }
    const delta = patch.list
      ? {
          list: Object.fromEntries(
            Object.entries(patch.list).filter(([k, v]) => user.list[k] !== v),
          ),
        }
      : patch;
    const s = state.current;
    s.pending++;
    save(true);
    s.queue = s.queue.then(async () => {
      try {
        await call("save", { name, patch: delta });
        s.version = "";
      } catch {
        s.failed = true;
        warn("Changes could not sync. Reload to restore the last saved copy.");
      } finally {
        s.pending--;
        if (!s.pending) save(false);
      }
    });
  }
  return { name, user, error, update, saving, ready };
}

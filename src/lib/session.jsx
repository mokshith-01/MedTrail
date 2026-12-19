import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

const KEY = "meditrail.session.v1";

const DEFAULTS = {
  role: null,
  actorId: null,
  profileId: null,
  lang: "en",
  textScale: 1,
  highContrast: false,
  simpleMode: false,
  reduceMotion: false,
  emergency: null,
  demoOffset: 0,
};

const SessionContext = createContext(null);

export function SessionProvider({ children }) {
  const [state, setState] = useState(DEFAULTS);
  const [hydrated, setHydrated] = useState(false);
  const [warning, setWarning] = useState(false);
  const lastActivity = useRef(Date.now());

  // Hydrate from storage after mount so server and first client render agree.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) setState({ ...DEFAULTS, ...JSON.parse(raw) });
    } catch {
      /* ignore corrupt storage */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage full or blocked */
    }
  }, [state, hydrated]);

  // Language, text scale, contrast and motion applied to the document.
  useEffect(() => {
    const html = document.documentElement;
    html.lang = state.lang;
    html.classList.toggle("hc", !!state.highContrast);
    html.classList.toggle("reduce-motion", !!state.reduceMotion);
    html.style.setProperty("--text-scale", String(state.textScale || 1));
  }, [state.lang, state.highContrast, state.reduceMotion, state.textScale]);

  const set = useCallback((patch) => setState((s) => ({ ...s, ...patch })), []);

  const login = useCallback((patch) => {
    lastActivity.current = Date.now();
    setState((s) => ({ ...s, ...patch, role: patch.role }));
  }, []);

  const logout = useCallback(() => {
    setWarning(false);
    setState((s) => ({ ...s, role: null, actorId: null, profileId: null, emergency: null }));
  }, []);

  const stay = useCallback(() => {
    lastActivity.current = Date.now();
    setWarning(false);
  }, []);

  // 15 minutes idle → sign out, with a 60 second warning first.
  useEffect(() => {
    if (!state.role) return;
    const mark = () => {
      lastActivity.current = Date.now();
      setWarning(false);
    };
    const events = ["mousemove", "keydown", "click", "scroll", "touchstart"];
    events.forEach((e) => window.addEventListener(e, mark, { passive: true }));
    const tick = window.setInterval(() => {
      const idle = Date.now() - lastActivity.current;
      if (idle > 15 * 60 * 1000) logout();
      else if (idle > 14 * 60 * 1000) setWarning(true);
    }, 5000);
    return () => {
      events.forEach((e) => window.removeEventListener(e, mark));
      window.clearInterval(tick);
    };
  }, [state.role, logout]);

  const value = useMemo(
    () => ({ ...state, hydrated, warning, set, login, logout, stay, setWarning }),
    [state, hydrated, warning, set, login, logout, stay],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used inside SessionProvider");
  return ctx;
}
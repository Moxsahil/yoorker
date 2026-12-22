import { useQueryClient } from "@tanstack/react-query";
import {
  appSessionSchema,
  meResponseSchema,
  type AppSession,
  type MeResponse,
} from "@yoorker/contracts";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { api, send, setToken, whenSignedOut } from "./client";
import { googleSignOut } from "./google";
import { deleteSecret, readSecret, writeSecret } from "./storage";

const KEY = "yoorker.session";

type State = { status: "loading" } | { status: "out" } | { status: "in"; me: MeResponse };

type Session = State & {
  start: (session: AppSession) => void;
  end: () => Promise<void>;
};

const SessionContext = createContext<Session | null>(null);

async function readSaved(): Promise<AppSession | null> {
  try {
    const raw = await readSecret(KEY);
    if (!raw) return null;
    const saved = appSessionSchema.safeParse(JSON.parse(raw));
    if (!saved.success || Date.parse(saved.data.expiresAt) <= Date.now()) return null;
    return saved.data;
  } catch {
    return null;
  }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const queries = useQueryClient();
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState<AppSession | null>(null);
  const token = saved?.token;

  useEffect(() => {
    void readSaved().then((found) => {
      setToken(found?.token ?? null);
      setSaved(found);
      setLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const write = saved ? writeSecret(KEY, JSON.stringify(saved)) : deleteSecret(KEY);
    write.catch(() => undefined);
  }, [loaded, saved]);

  useEffect(() => {
    if (!token) return;
    api("/auth/me", meResponseSchema)
      .then((me) => setSaved((s) => (s?.token === token ? { ...s, me } : s)))
      .catch(() => undefined);
  }, [token]);

  const forget = useCallback(() => {
    setToken(null);
    setSaved(null);
    queries.clear();
  }, [queries]);

  useEffect(() => whenSignedOut(forget), [forget]);

  const start = useCallback((session: AppSession) => {
    setToken(session.token);
    setSaved(session);
  }, []);

  const end = useCallback(async () => {
    await send("/auth/logout", { method: "POST" }).catch(() => undefined);
    await googleSignOut();
    forget();
  }, [forget]);

  const value = useMemo<Session>(() => {
    const state: State = !loaded
      ? { status: "loading" }
      : saved
        ? { status: "in", me: saved.me }
        : { status: "out" };
    return { ...state, start, end };
  }, [loaded, saved, start, end]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession needs a SessionProvider");
  return session;
}

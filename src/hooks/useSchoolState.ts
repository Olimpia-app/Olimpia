import { useEffect, useState, useCallback } from "react";
import type { SoonKey, SoonThreshold, SoonThresholds, StatusKey } from "@/data/types";
import { DEFAULT_SOON_THRESHOLDS } from "@/data/types";
import { supabase } from "@/integrations/supabase/client";

const KEY = "olimpia:school-state:v1";
const META_KEY = "olimpia:school-state-meta:v1";

export interface SchoolNote {
  id: string;
  text: string;
  createdAt: string;
}

export interface SchoolState {
  enrolled: Record<string, boolean>;
  statusOverride: Record<string, StatusKey | "">;
  notes: Record<string, SchoolNote[]>;
  soonThresholds: SoonThresholds;
}

interface CacheMeta {
  userId: string;
  updatedAt: string;
}

function loadMeta(): CacheMeta | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(META_KEY);
    return raw ? (JSON.parse(raw) as CacheMeta) : null;
  } catch {
    return null;
  }
}

function saveMeta(meta: CacheMeta | null) {
  if (typeof window === "undefined") return;
  if (!meta) window.localStorage.removeItem(META_KEY);
  else window.localStorage.setItem(META_KEY, JSON.stringify(meta));
}

function defaultState(): SchoolState {
  return {
    enrolled: {},
    statusOverride: {},
    notes: {},
    soonThresholds: { ...DEFAULT_SOON_THRESHOLDS },
  };
}

function loadLocal(): SchoolState {
  if (typeof window === "undefined") return defaultState();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as Partial<SchoolState>;
    return {
      enrolled: { ...defaultState().enrolled, ...(parsed.enrolled ?? {}) },
      statusOverride: parsed.statusOverride ?? {},
      notes: parsed.notes ?? {},
      soonThresholds: { ...DEFAULT_SOON_THRESHOLDS, ...(parsed.soonThresholds ?? {}) },
    };
  } catch {
    return defaultState();
  }
}

let _state: SchoolState | null = null;
let _userId: string | null = null;
let _hydrating = false;
let _hydrated = false;
const listeners = new Set<() => void>();

function getState() {
  if (_state === null) _state = loadLocal();
  return _state;
}

// Initialize state once at module load
if (typeof window !== "undefined") {
  _state = loadLocal();
}

async function persist(next: SchoolState) {
  _state = next;
  if (typeof window !== "undefined") {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  }
  if (_userId) {
    const { data } = await supabase
      .from("user_preferences")
      .upsert(
        {
          user_id: _userId,
          enrolled: next.enrolled as unknown as Record<string, boolean>,
          status_override: next.statusOverride as unknown as Record<string, string>,
          notes: next.notes as unknown as Record<string, unknown>,
          soon_thresholds: next.soonThresholds as unknown as Record<string, unknown>,
        } as never,
        { onConflict: "user_id" },
      )
      .select("updated_at")
      .maybeSingle();
    const updatedAt = (data as { updated_at?: string } | null)?.updated_at;
    if (updatedAt) saveMeta({ userId: _userId, updatedAt });
  }
  listeners.forEach((l) => l());
}

function setState(next: SchoolState) {
  void persist(next);
}

async function hydrateFromCloud(force = false) {
  // Prevent concurrent hydrations
  if (_hydrating) return;
  // Skip if already hydrated for current session (unless forced)
  if (_hydrated && !force) return;
  
  _hydrating = true;
  
  try {
    const { data: u } = await supabase.auth.getUser();
    const uid = u.user?.id ?? null;
    _userId = uid;
    if (!uid) {
      saveMeta(null);
      _hydrated = true;
      return;
    }

    // Delta check: only refetch the full row if the remote updated_at differs
    // from what we already have cached locally for this user.
    const meta = loadMeta();
    if (meta && meta.userId === uid) {
      const { data: head } = await supabase
        .from("user_preferences")
        .select("updated_at")
        .eq("user_id", uid)
        .maybeSingle();
      const remoteUpdatedAt = (head as { updated_at?: string } | null)?.updated_at;
      if (remoteUpdatedAt && remoteUpdatedAt === meta.updatedAt) {
        _hydrated = true;
        return; // nothing changed — local cache is up to date
      }
    }

    const { data } = await supabase
      .from("user_preferences")
      .select("enrolled, status_override, notes, soon_thresholds, updated_at")
      .eq("user_id", uid)
      .maybeSingle();
    if (!data) {
      _hydrated = true;
      return;
    }
    _state = {
      enrolled: (data.enrolled as unknown as Record<string, boolean>) ?? {},
      statusOverride: (data.status_override as unknown as Record<string, StatusKey | "">) ?? {},
      notes: (data.notes as unknown as Record<string, SchoolNote[]>) ?? {},
      soonThresholds: { ...DEFAULT_SOON_THRESHOLDS, ...((data.soon_thresholds as unknown as Partial<SoonThresholds>) ?? {}) },
    };
    if (typeof window !== "undefined") {
      window.localStorage.setItem(KEY, JSON.stringify(_state));
    }
    const updatedAt = (data as { updated_at?: string }).updated_at;
    if (updatedAt) saveMeta({ userId: uid, updatedAt });
    _hydrated = true;
    listeners.forEach((l) => l());
  } finally {
    _hydrating = false;
  }
}

export function useSchoolState() {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    // Only hydrate from cloud once, not on every mount
    void hydrateFromCloud();
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
        // Force hydration on auth change
        _hydrated = false;
        void hydrateFromCloud(true);
      }
    });
    return () => {
      listeners.delete(l);
      sub.subscription.unsubscribe();
    };
  }, []);

  const state = getState();

  const setEnrolled = useCallback((slug: string, value: boolean) => {
    setState({ ...getState(), enrolled: { ...getState().enrolled, [slug]: value } });
  }, []);
  const setStatusOverride = useCallback((slug: string, value: StatusKey | "") => {
    setState({ ...getState(), statusOverride: { ...getState().statusOverride, [slug]: value } });
  }, []);
  const addNote = useCallback((slug: string, text: string) => {
    const cur = getState();
    const list = cur.notes[slug] ?? [];
    const note: SchoolNote = {
      id: Math.random().toString(36).slice(2),
      text,
      createdAt: new Date().toISOString(),
    };
    setState({ ...cur, notes: { ...cur.notes, [slug]: [note, ...list] } });
  }, []);
  const removeNote = useCallback((slug: string, id: string) => {
    const cur = getState();
    const list = (cur.notes[slug] ?? []).filter((n) => n.id !== id);
    setState({ ...cur, notes: { ...cur.notes, [slug]: list } });
  }, []);
  const setSoonThreshold = useCallback((key: SoonKey, value: SoonThreshold) => {
    const cur = getState();
    setState({ ...cur, soonThresholds: { ...cur.soonThresholds, [key]: value } });
  }, []);

  return {
    state,
    isEnrolled: (slug: string) => !!state.enrolled[slug],
    getStatusOverride: (slug: string) => state.statusOverride[slug] || "",
    getNotes: (slug: string) => state.notes[slug] ?? [],
    setEnrolled,
    setStatusOverride,
    addNote,
    removeNote,
    setSoonThreshold,
  };
}

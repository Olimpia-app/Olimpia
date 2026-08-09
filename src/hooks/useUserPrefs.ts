import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORIES } from "@/data/categories";

const KEY = "olimpia:user-prefs:v1";

export interface UserPrefs {
  /** Override de cor primária (CSS valor — ex.: oklch ou hex). null = padrão. */
  accent: string | null;
  /** Cor final do degradê da marca. null = padrão. */
  accentTo: string | null;
  /** Cores por área do conhecimento (categoria). */
  categoryColors: Record<string, string>;
  /** Slugs ocultos para esse usuário. */
  hiddenOlympiads: string[];
  /** Slugs favoritos para esse usuário. */
  favorites: string[];
  /** Densidade compacta. */
  compact: boolean;
  /** Ocultar valores monetários de inscrição. */
  hideFees: boolean;
}

export const DEFAULT_PREFS: UserPrefs = {
  accent: null,
  accentTo: null,
  categoryColors: {},
  hiddenOlympiads: [],
  favorites: [],
  compact: false,
  hideFees: false,
};

const DEFAULT = DEFAULT_PREFS;

function read(): UserPrefs {
  if (typeof window === "undefined") return DEFAULT;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULT;
    const parsed = JSON.parse(raw) as Partial<UserPrefs>;
    return { ...DEFAULT, ...parsed };
  } catch {
    return DEFAULT;
  }
}

function write(value: UserPrefs) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(value));
  } catch { /* ignore */ }
  window.dispatchEvent(new CustomEvent("olimpia:user-prefs"));
}

let cached: UserPrefs | null = null;

export function getUserPrefs(): UserPrefs {
  if (cached) return cached;
  cached = read();
  return cached;
}

/* ---------------- Cloud sync ---------------- */

let cloudHydrated = false;

async function pushToCloud(value: UserPrefs) {
  try {
    const { data } = await supabase.auth.getUser();
    const uid = data.user?.id;
    if (!uid) return;
    await supabase.from("user_preferences").upsert(
      {
        user_id: uid,
        theme_overrides: {
          accent: value.accent,
          accentTo: value.accentTo,
          categoryColors: value.categoryColors,
          favorites: value.favorites,
        } as never,
        hidden_olympiads: value.hiddenOlympiads as never,
        compact_density: value.compact,
        hide_fee_values: value.hideFees,
      },
      { onConflict: "user_id" },
    );
  } catch { /* offline / signed out — localStorage keeps the value */ }
}

/** Pull cloud prefs once per session (called by the root layout). */
export async function hydrateUserPrefsFromCloud(): Promise<UserPrefs | null> {
  if (cloudHydrated) return null;
  cloudHydrated = true;
  try {
    const { data: u } = await supabase.auth.getUser();
    const uid = u.user?.id;
    if (!uid) return null;
    const { data } = await supabase
      .from("user_preferences")
      .select("theme_overrides, hidden_olympiads, compact_density, hide_fee_values")
      .eq("user_id", uid)
      .maybeSingle();
    if (!data) return null;
    const t = (data.theme_overrides ?? {}) as Partial<UserPrefs>;
    const next: UserPrefs = {
      accent: t.accent ?? null,
      accentTo: t.accentTo ?? null,
      categoryColors: (t.categoryColors as Record<string, string>) ?? {},
      favorites: Array.isArray(t.favorites) ? (t.favorites as string[]) : [],
      hiddenOlympiads: Array.isArray(data.hidden_olympiads)
        ? (data.hidden_olympiads as string[])
        : [],
      compact: !!data.compact_density,
      hideFees: !!data.hide_fee_values,
    };
    cached = next;
    if (typeof window !== "undefined") {
      try { window.localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ }
      window.dispatchEvent(new CustomEvent("olimpia:user-prefs"));
    }
    return next;
  } catch {
    return null;
  }
}

/** Reset the hydration guard (e.g. after sign in/out). */
export function resetUserPrefsHydration() {
  cloudHydrated = false;
}

export function useUserPrefs() {
  const [prefs, setPrefs] = useState<UserPrefs>(() => {
    cached = cached ?? read();
    return cached;
  });

  useEffect(() => {
    const handler = () => {
      cached = read();
      setPrefs(cached);
    };
    window.addEventListener("olimpia:user-prefs", handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener("olimpia:user-prefs", handler);
      window.removeEventListener("storage", handler);
    };
  }, []);

  const update = useCallback((patch: Partial<UserPrefs>) => {
    const next = { ...read(), ...patch };
    cached = next;
    write(next);
    setPrefs(next);
    void pushToCloud(next);
  }, []);

  const reset = useCallback(() => {
    cached = DEFAULT;
    write(DEFAULT);
    setPrefs(DEFAULT);
    void pushToCloud(DEFAULT);
  }, []);

  return { prefs, update, reset };
}

/* ---------------- Color helpers ---------------- */

function hexToRgb(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

/** Relative luminance — used to pick readable text over a custom color. */
export function readableForeground(color: string): string {
  const rgb = hexToRgb(color);
  if (!rgb) return "oklch(1 0 0)";
  const [r, g, b] = rgb.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.55 ? "oklch(0.2 0.03 255)" : "oklch(1 0 0)";
}

/** Apply prefs to the document — brand gradient, area colors, density attribute. */
export function applyUserPrefsToDocument(prefs: UserPrefs) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;

  if (prefs.accent) {
    root.style.setProperty("--primary", prefs.accent);
    root.style.setProperty("--ring", prefs.accent);
    root.style.setProperty("--sidebar-primary", prefs.accent);
    root.style.setProperty("--brand-from", prefs.accent);
    root.style.setProperty("--primary-foreground", readableForeground(prefs.accent));
    root.style.setProperty("--brand-to", prefs.accentTo ?? prefs.accent);
  } else {
    for (const p of ["--primary", "--ring", "--sidebar-primary", "--brand-from", "--brand-to", "--primary-foreground"]) {
      root.style.removeProperty(p);
    }
  }

  for (const c of CATEGORIES) {
    const custom = prefs.categoryColors[c.id];
    if (custom) {
      root.style.setProperty(`--cat-${c.token}`, custom);
      root.style.setProperty(`--cat-${c.token}-foreground`, readableForeground(custom));
      root.style.setProperty(
        `--cat-${c.token}-soft`,
        `color-mix(in oklab, ${custom} 16%, var(--background))`,
      );
    } else {
      root.style.removeProperty(`--cat-${c.token}`);
      root.style.removeProperty(`--cat-${c.token}-foreground`);
      root.style.removeProperty(`--cat-${c.token}-soft`);
    }
  }

  if (prefs.compact) root.setAttribute("data-density", "compact");
  else root.removeAttribute("data-density");
}

import { useEffect, useState } from "react";
import { useOlympiads } from "@/data/olympiadsRuntime";
import { useAuth } from "@/hooks/useAuth";
import { useSchoolSettingsSync } from "@/hooks/useSchoolSettingsSync";
import { supabase } from "@/integrations/supabase/client";
import type { Olympiad } from "@/data/types";
import { useUserPrefs } from "@/hooks/useUserPrefs";

export type AudienceLevel = "Fundamental I" | "Fundamental II" | "Ensino Médio";
export const ALL_LEVELS: AudienceLevel[] = ["Fundamental I", "Fundamental II", "Ensino Médio"];

const LS_KEY = "olimpia:school-audience-levels:v1";

function readCache(schoolId: string): AudienceLevel[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { schoolId: string; levels: AudienceLevel[] };
    return parsed.schoolId === schoolId ? parsed.levels : null;
  } catch {
    return null;
  }
}
function writeCache(schoolId: string, levels: AudienceLevel[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LS_KEY, JSON.stringify({ schoolId, levels }));
  } catch { /* ignore */ }
}

/** Fetch the school's audience_levels (null = no filter / show all). */
export function useSchoolAudienceLevels(): { levels: AudienceLevel[] | null; schoolId: string | null } {
  const { profile } = useAuth();
  const sync = useSchoolSettingsSync();
  const schoolId = sync.schoolId;
  const [levels, setLevels] = useState<AudienceLevel[] | null>(() =>
    schoolId ? readCache(schoolId) : null,
  );

  useEffect(() => {
    if (!schoolId) { setLevels(null); return; }
    const cached = readCache(schoolId);
    if (cached) setLevels(cached);
    supabase.from("schools").select("audience_levels").eq("id", schoolId).maybeSingle()
      .then(({ data }) => {
        const next = (data?.audience_levels as AudienceLevel[] | undefined) ?? ALL_LEVELS;
        setLevels(next);
        writeCache(schoolId, next);
      });
  }, [schoolId, profile?.id]);

  return { levels, schoolId };
}

export function filterOlympiadsByLevels(list: Olympiad[], levels: AudienceLevel[] | null): Olympiad[] {
  if (!levels || levels.length === 0 || levels.length >= ALL_LEVELS.length) return list;
  const set = new Set(levels);
  return list.filter((o) => {
    const aud = o.audience ?? [];
    if (aud.length === 0) return true; // unspecified = visible to all
    return aud.some((a) => set.has(a as AudienceLevel));
  });
}

/** Olympiads filtered by the active school's audience levels (if any). */
export function useVisibleOlympiads() {
  const all = useOlympiads();
  const { levels } = useSchoolAudienceLevels();
  const { prefs } = useUserPrefs();
  const audienceFiltered = filterOlympiadsByLevels(all.list, levels);
  const hidden = new Set(prefs.hiddenOlympiads);
  const list = audienceFiltered.filter((o) => !hidden.has(o.slug));
  const bySlug = Object.fromEntries(list.map((o) => [o.slug, o]));
  return { list, bySlug, levels, fullList: all.list, fullBySlug: all.bySlug, loading: all.loading };
}
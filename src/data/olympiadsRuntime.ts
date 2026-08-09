import { useQuery } from "@tanstack/react-query";
import { OLYMPIADS } from "@/data/olympiads";
import type { Olympiad, OlympiadEvent, EventType, StatusKey } from "@/data/types";
import type { CategoryId } from "@/data/categories";
import { supabase } from "@/integrations/supabase/client";

export interface OverrideData {
  name?: string;
  acronym?: string;
  category?: CategoryId;
  organizer?: string | null;
  audience?: string[];
  subjects?: string[];
  website?: string | null;
  regulation?: string | null;
  instagram?: string | null;
  youtube?: string | null;
  description?: string | null;
  logo_url?: string | null;
  has_fee?: boolean;
  default_status?: StatusKey;
  is_new?: boolean;
}

export interface OverrideRow {
  slug: string;
  data: OverrideData;
  deleted: boolean;
}

export interface EventRow {
  id: string;
  slug: string;
  type: EventType;
  label: string | null;
  start_date: string;
  end_date: string | null;
  sort: number;
}

/** Olimpíada criada por um usuário/escola (tabela user_olympiads). */
export interface UserOlympiadData extends OverrideData {
  events?: { type: EventType; label?: string; start: string; end?: string }[];
}

export interface UserOlympiadRow {
  id: string;
  slug: string;
  owner_id: string;
  school_id: string | null;
  scope: "user" | "school";
  data: UserOlympiadData;
}

export interface UserOwnedInfo {
  id: string;
  scope: "user" | "school";
  owner_id: string;
}

function applyOverride(base: Olympiad | null, ov: OverrideData, slug: string): Olympiad {
  const o: Olympiad = base
    ? { ...base }
    : {
        slug,
        acronym: ov.acronym ?? slug.toUpperCase(),
        name: ov.name ?? slug,
        category: (ov.category as CategoryId) ?? "math",
        events: [],
      };
  if (ov.name != null) o.name = ov.name;
  if (ov.acronym != null) o.acronym = ov.acronym;
  if (ov.category != null) o.category = ov.category;
  if (ov.organizer !== undefined) o.organizer = ov.organizer ?? undefined;
  if (ov.audience != null) o.audience = ov.audience;
  if (ov.subjects != null) o.subjects = ov.subjects;
  if (ov.website !== undefined) o.website = ov.website ?? undefined;
  if (ov.regulation !== undefined) o.regulation = ov.regulation ?? undefined;
  if (ov.instagram !== undefined) o.instagram = ov.instagram ?? undefined;
  if (ov.youtube !== undefined) o.youtube = ov.youtube ?? undefined;
  if (ov.description !== undefined) o.description = ov.description ?? undefined;
  if (ov.has_fee != null) o.hasFee = ov.has_fee;
  if (ov.default_status) o.defaultStatus = ov.default_status;
  return o;
}

export function mergeOlympiads(
  overrides: OverrideRow[],
  eventRows: EventRow[],
  userRows: UserOlympiadRow[] = [],
): { list: Olympiad[]; bySlug: Record<string, Olympiad>; userOwned: Record<string, UserOwnedInfo> } {
  const ovBySlug = new Map(overrides.map((o) => [o.slug, o]));
  const eventsBySlug = new Map<string, OlympiadEvent[]>();
  for (const r of eventRows) {
    const arr = eventsBySlug.get(r.slug) ?? [];
    arr.push({
      type: r.type,
      label: r.label ?? undefined,
      start: r.start_date,
      end: r.end_date ?? undefined,
    });
    eventsBySlug.set(r.slug, arr);
  }
  for (const arr of eventsBySlug.values()) arr.sort((a, b) => a.start.localeCompare(b.start));

  const result: Olympiad[] = [];
  const seen = new Set<string>();

  for (const base of OLYMPIADS) {
    const ov = ovBySlug.get(base.slug);
    if (ov?.deleted) continue;
    const merged = ov ? applyOverride(base, ov.data, base.slug) : { ...base };
    const dbEvents = eventsBySlug.get(base.slug);
    if (dbEvents) merged.events = dbEvents;
    result.push(merged);
    seen.add(base.slug);
  }

  for (const ov of overrides) {
    if (seen.has(ov.slug)) continue;
    if (ov.deleted) continue;
    const merged = applyOverride(null, ov.data, ov.slug);
    merged.events = eventsBySlug.get(ov.slug) ?? [];
    result.push(merged);
  }

  const userOwned: Record<string, UserOwnedInfo> = {};
  for (const row of userRows) {
    const merged = applyOverride(null, row.data, row.slug);
    merged.events = (row.data.events ?? [])
      .filter((e) => e.start)
      .map((e) => ({ type: e.type, label: e.label || undefined, start: e.start, end: e.end || undefined }))
      .sort((a, b) => a.start.localeCompare(b.start));
    const existingIdx = result.findIndex((o) => o.slug === row.slug);
    if (existingIdx >= 0) result[existingIdx] = merged;
    else result.push(merged);
    userOwned[row.slug] = { id: row.id, scope: row.scope, owner_id: row.owner_id };
  }

  const bySlug = Object.fromEntries(result.map((o) => [o.slug, o]));
  return { list: result, bySlug, userOwned };
}

async function fetchMerged() {
  const [{ data: ov }, { data: ev }, { data: uo }] = await Promise.all([
    supabase.from("olympiad_overrides").select("slug, data, deleted"),
    supabase.from("olympiad_events_db").select("id, slug, type, label, start_date, end_date, sort"),
    supabase.from("user_olympiads").select("id, slug, owner_id, school_id, scope, data"),
  ]);
  return mergeOlympiads(
    (ov ?? []) as OverrideRow[],
    (ev ?? []) as EventRow[],
    (uo ?? []) as unknown as UserOlympiadRow[],
  );
}

export function useOlympiads() {
  const q = useQuery({
    queryKey: ["olympiads-merged"],
    queryFn: fetchMerged,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes (formerly cacheTime)
    placeholderData: () => mergeOlympiads([], []),
    refetchOnWindowFocus: false,
  });
  const data = q.data ?? mergeOlympiads([], [], []);
  return {
    list: data.list,
    bySlug: data.bySlug,
    userOwned: data.userOwned,
    loading: q.isLoading,
    refetch: q.refetch,
  };
}

export const OLYMPIADS_QUERY_KEY = ["olympiads-merged"] as const;

import { useEffect, useMemo, useState, useCallback } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useSchoolState } from "@/hooks/useSchoolState";
import { supabase } from "@/integrations/supabase/client";

interface RemoteRow {
  olympiad_id: string;
  inscrita: boolean;
}

// Module-level cache for remote school settings
const remoteCache = new Map<string, { data: Record<string, boolean>; timestamp: number }>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes cache
// Track which school is currently loaded at module level to survive remounts
let _currentLoadedSchoolId: string | null = null;
let _isLoading = false;

// LocalStorage keys for persistent cache
const LS_CACHE_KEY = "olimpia:school-settings-cache:v1";
const LS_SCHOOL_ID_KEY = "olimpia:resolved-school-id:v1";

function getCachedData(schoolId: string): Record<string, boolean> | null {
  // First check module-level cache
  const cached = remoteCache.get(schoolId);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }
  
  // Then check localStorage
  if (typeof window !== "undefined") {
    try {
      const lsData = window.localStorage.getItem(LS_CACHE_KEY);
      if (lsData) {
        const parsed = JSON.parse(lsData) as { schoolId: string; data: Record<string, boolean>; timestamp: number };
        if (parsed.schoolId === schoolId && Date.now() - parsed.timestamp < CACHE_TTL) {
          // Restore to module-level cache
          remoteCache.set(schoolId, { data: parsed.data, timestamp: parsed.timestamp });
          return parsed.data;
        }
      }
    } catch { /* ignore */ }
  }
  
  return null;
}

function setCachedData(schoolId: string, data: Record<string, boolean>) {
  const timestamp = Date.now();
  remoteCache.set(schoolId, { data, timestamp });
  
  // Also persist to localStorage
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(LS_CACHE_KEY, JSON.stringify({ schoolId, data, timestamp }));
    } catch { /* ignore */ }
  }
}

function getResolvedSchoolIdFromCache(userId: string): string | null {
  if (typeof window !== "undefined") {
    try {
      const lsData = window.localStorage.getItem(LS_SCHOOL_ID_KEY);
      if (lsData) {
        const parsed = JSON.parse(lsData) as { userId: string; schoolId: string };
        if (parsed.userId === userId) {
          return parsed.schoolId;
        }
      }
    } catch { /* ignore */ }
  }
  return null;
}

function setResolvedSchoolIdCache(userId: string, schoolId: string) {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(LS_SCHOOL_ID_KEY, JSON.stringify({ userId, schoolId }));
    } catch { /* ignore */ }
  }
}

export interface UseSchoolSettingsSyncResult {
  source: "local" | "remote";
  readOnly: boolean;
  readOnlyReason?: string;
  schoolId: string | null;
  isEnrolled: (slug: string) => boolean;
  setEnrolled: (slug: string, value: boolean) => void | Promise<void>;
  /** Admin only — change which school is being edited */
  setActiveSchoolId?: (id: string | null) => void;
}

export function useSchoolSettingsSync(): UseSchoolSettingsSyncResult {
  const { profile, loading: authLoading } = useAuth();
  const local = useSchoolState();
  const [activeSchoolId, setActiveSchoolId] = useState<string | null>(null);
  
  // Initialize remote state from localStorage cache (profile not available yet during init)
  const [remote, setRemote] = useState<Record<string, boolean>>(() => {
    // Try to restore from localStorage on initial render
    if (typeof window !== "undefined") {
      try {
        const lsData = window.localStorage.getItem(LS_CACHE_KEY);
        if (lsData) {
          const parsed = JSON.parse(lsData) as { schoolId: string; data: Record<string, boolean>; timestamp: number };
          if (Date.now() - parsed.timestamp < CACHE_TTL) {
            // Pre-populate module cache too
            remoteCache.set(parsed.schoolId, { data: parsed.data, timestamp: parsed.timestamp });
            _currentLoadedSchoolId = parsed.schoolId;
            return parsed.data;
          }
        }
      } catch { /* ignore */ }
    }
    return {};
  });
  
  const [loadedFor, setLoadedFor] = useState<string | null>(() => {
    // Check localStorage for previously loaded school
    if (typeof window !== "undefined") {
      try {
        const lsData = window.localStorage.getItem(LS_CACHE_KEY);
        if (lsData) {
          const parsed = JSON.parse(lsData) as { schoolId: string; timestamp: number };
          if (Date.now() - parsed.timestamp < CACHE_TTL) {
            return parsed.schoolId;
          }
        }
      } catch { /* ignore */ }
    }
    return _currentLoadedSchoolId;
  });

  // Decide source + active school
  const decision = useMemo(() => {
    if (!profile) return { mode: "local" as const, schoolId: null, readOnly: false, reason: undefined };
    if (profile.role === "aluno") {
      if (profile.school_id) {
        return { mode: "remote" as const, schoolId: profile.school_id, readOnly: true, reason: "Definido pela escola" };
      }
      return { mode: "local" as const, schoolId: null, readOnly: false };
    }
    if (profile.role === "professor" && profile.school_id) {
      return { mode: "remote" as const, schoolId: profile.school_id, readOnly: false };
    }
    if (profile.role === "escola") {
      // resolve school owned by this user (deferred — looked up below)
      return { mode: "remote" as const, schoolId: profile.school_id, readOnly: false, resolveEscola: true };
    }
    if (profile.role === "admin") {
      return { mode: "remote" as const, schoolId: activeSchoolId, readOnly: !activeSchoolId, reason: activeSchoolId ? undefined : "Selecione uma escola" };
    }
    return { mode: "local" as const, schoolId: null, readOnly: false };
  }, [profile, activeSchoolId]);

  // For "escola" role: find school where created_by = profile.id
  // Use cached value for instant loading on subsequent visits
  const [resolvedSchoolId, setResolvedSchoolId] = useState<string | null>(() => {
    // Try to get from localStorage on init (profile not available yet)
    if (typeof window !== "undefined") {
      try {
        const lsData = window.localStorage.getItem(LS_SCHOOL_ID_KEY);
        if (lsData) {
          const parsed = JSON.parse(lsData) as { userId: string; schoolId: string };
          return parsed.schoolId;
        }
      } catch { /* ignore */ }
    }
    return null;
  });
  
  useEffect(() => {
    if (decision.mode === "remote" && (decision as { resolveEscola?: boolean }).resolveEscola && profile) {
      // First check cache - must match current user
      const cached = getResolvedSchoolIdFromCache(profile.id);
      if (cached) {
        setResolvedSchoolId(cached);
        return;
      }
      // If cached value doesn't match current user, clear it and fetch
      setResolvedSchoolId(null);
      // If not cached, fetch from Supabase
      supabase.from("schools").select("id").eq("created_by", profile.id).maybeSingle()
        .then(({ data }) => {
          const schoolId = data?.id ?? null;
          setResolvedSchoolId(schoolId);
          if (schoolId) {
            setResolvedSchoolIdCache(profile.id, schoolId);
          }
        });
    }
  }, [decision, profile]);

  const effectiveSchoolId = (decision as { resolveEscola?: boolean }).resolveEscola
    ? resolvedSchoolId
    : decision.schoolId;

  // Load remote rows when applicable
  useEffect(() => {
    console.log("[v0] useSchoolSettingsSync effect", {
      authLoading,
      mode: decision.mode,
      effectiveSchoolId,
      loadedFor,
      hasCache: effectiveSchoolId ? !!getCachedData(effectiveSchoolId) : false
    });
    
    // Don't do anything while auth is still loading - we preserve initial cache state
    if (authLoading) {
      console.log("[v0] Skipping - auth loading");
      return;
    }
    
    // If we're in local mode (no school association), clear remote state
    if (decision.mode !== "remote" || !effectiveSchoolId) {
      console.log("[v0] Local mode - clearing remote state");
      setRemote({});
      setLoadedFor(null);
      _currentLoadedSchoolId = null;
      return;
    }
    
    // If already loaded for this school, skip
    if (loadedFor === effectiveSchoolId) {
      console.log("[v0] Already loaded for school:", effectiveSchoolId);
      return;
    }
    
    // Check if cache has data for a DIFFERENT school - if so, clear it
    if (loadedFor && loadedFor !== effectiveSchoolId) {
      console.log("[v0] Different school - clearing cache");
      setRemote({});
      setLoadedFor(null);
    }
    
    // Prevent concurrent fetches
    if (_isLoading) {
      console.log("[v0] Already loading");
      return;
    }
    
    // Check module-level cache first
    const cached = getCachedData(effectiveSchoolId);
    if (cached) {
      console.log("[v0] Using cached data:", cached);
      setRemote(cached);
      setLoadedFor(effectiveSchoolId);
      _currentLoadedSchoolId = effectiveSchoolId;
      return;
    }
    
    console.log("[v0] Fetching from Supabase for school:", effectiveSchoolId);
    _isLoading = true;
    const startTime = Date.now();
    supabase
      .from("school_settings")
      .select("olympiad_id, inscrita")
      .eq("school_id", effectiveSchoolId)
      .then(({ data, error }) => {
        console.log("[v0] Supabase response in", Date.now() - startTime, "ms", { data, error });
        const map: Record<string, boolean> = {};
        for (const r of (data ?? []) as RemoteRow[]) map[r.olympiad_id] = r.inscrita;
        // Update both module-level and localStorage cache
        setCachedData(effectiveSchoolId, map);
        setRemote(map);
        setLoadedFor(effectiveSchoolId);
        _currentLoadedSchoolId = effectiveSchoolId;
        _isLoading = false;
      });
  }, [authLoading, decision.mode, effectiveSchoolId, loadedFor]);

  const setEnrolledRemote = useCallback(
    async (slug: string, value: boolean) => {
      if (!effectiveSchoolId) return;
      setRemote((cur) => {
        const updated = { ...cur, [slug]: value };
        // Update both module-level and localStorage cache immediately
        setCachedData(effectiveSchoolId, updated);
        return updated;
      });
      const { data: existing } = await supabase
        .from("school_settings")
        .select("id")
        .eq("school_id", effectiveSchoolId)
        .eq("olympiad_id", slug)
        .maybeSingle();
      if (existing) {
        await supabase.from("school_settings").update({ inscrita: value }).eq("id", existing.id);
      } else {
        await supabase.from("school_settings").insert({ school_id: effectiveSchoolId, olympiad_id: slug, inscrita: value });
      }
    },
    [effectiveSchoolId],
  );

  if (decision.mode === "local") {
    return {
      source: "local",
      readOnly: false,
      schoolId: null,
      isEnrolled: local.isEnrolled,
      setEnrolled: local.setEnrolled,
      setActiveSchoolId: profile?.role === "admin" ? setActiveSchoolId : undefined,
    };
  }

  return {
    source: "remote",
    readOnly: decision.readOnly,
    readOnlyReason: decision.reason,
    schoolId: effectiveSchoolId,
    isEnrolled: (slug) => !!remote[slug],
    setEnrolled: setEnrolledRemote,
    setActiveSchoolId: profile?.role === "admin" ? setActiveSchoolId : undefined,
  };
}

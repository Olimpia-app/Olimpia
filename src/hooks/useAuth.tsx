import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type AppRole = "admin" | "escola" | "professor" | "aluno" | "user";

export interface AppProfile {
  id: string;
  username: string | null;
  display_name: string | null;
  email_real: string | null;
  user_type: string | null;
  role: AppRole;
  school_id: string | null;
  cidade: string | null;
  estado: string | null;
}

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: AppProfile | null;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<AppProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = async (uid: string) => {
    const [{ data: prof }, { data: roles }] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, username, display_name, email, user_type, school_id, cidade, estado")
        .eq("id", uid)
        .maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", uid),
    ]);

    if (!prof) {
      setProfile(null);
      return;
    }

    const roleList = (roles ?? []).map((r) => r.role as AppRole);
    const role: AppRole =
      roleList.find((r) => r === "admin") ??
      roleList.find((r) => ["escola", "professor", "aluno"].includes(r)) ??
      "user";

    setProfile({
      id: prof.id,
      username: (prof as { username: string | null }).username ?? null,
      display_name: prof.display_name,
      email_real: prof.email,
      user_type: prof.user_type,
      role,
      school_id: prof.school_id,
      cidade: (prof as { cidade: string | null }).cidade ?? null,
      estado: (prof as { estado: string | null }).estado ?? null,
    });
  };

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event, newSession) => {
      setSession(newSession);
      setUser(newSession?.user ?? null);
      if (event === "SIGNED_IN" && typeof window !== "undefined") {
        // Discard guest-mode school selections so they don't leak into the logged-in session
        try { window.localStorage.removeItem("olimpia:school-state:v1"); } catch { /* ignore */ }
      }
      if (newSession?.user) {
        // defer to avoid deadlock
        setTimeout(() => loadProfile(newSession.user.id), 0);
      } else {
        setProfile(null);
      }
    });

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setUser(data.session?.user ?? null);
      if (data.session?.user) {
        loadProfile(data.session.user.id).finally(() => setLoading(false));
      } else {
        setLoading(false);
      }
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
  };

  const refreshProfile = async () => {
    if (user) {
      await loadProfile(user.id);
      return;
    }

    const { data } = await supabase.auth.getUser();
    if (data.user) await loadProfile(data.user.id);
  };

  return (
    <AuthContext.Provider value={{ user, session, profile, loading, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

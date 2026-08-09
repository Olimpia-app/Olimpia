import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const KEY = "olimpia:theme";
type Theme = "light" | "dark";

function applyTheme(t: Theme) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (t === "dark") root.classList.add("dark");
  else root.classList.remove("dark");
}

async function persistTheme(t: Theme) {
  if (typeof window !== "undefined") window.localStorage.setItem(KEY, t);
  const { data } = await supabase.auth.getUser();
  const uid = data.user?.id;
  if (!uid) return;
  await supabase
    .from("user_preferences")
    .upsert({ user_id: uid, theme: t }, { onConflict: "user_id" });
}

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>("light");

  useEffect(() => {
    const stored = (typeof window !== "undefined" && window.localStorage.getItem(KEY)) as Theme | null;
    const initial: Theme = stored === "dark" || stored === "light" ? stored : "light";
    setThemeState(initial);
    applyTheme(initial);

    // hydrate from cloud when signed in
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      const uid = u.user?.id;
      if (!uid) return;
      const { data } = await supabase
        .from("user_preferences")
        .select("theme")
        .eq("user_id", uid)
        .maybeSingle();
      const remote = data?.theme as Theme | null | undefined;
      if (remote === "dark" || remote === "light") {
        setThemeState(remote);
        applyTheme(remote);
        if (typeof window !== "undefined") window.localStorage.setItem(KEY, remote);
      }
    })();
  }, []);

  const setTheme = (t: Theme) => {
    setThemeState(t);
    applyTheme(t);
    void persistTheme(t);
  };
  const toggle = () => setTheme(theme === "dark" ? "light" : "dark");

  return { theme, setTheme, toggle };
}

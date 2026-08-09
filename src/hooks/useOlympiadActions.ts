import { useCallback } from "react";
import { toast } from "sonner";
import { useUserPrefs } from "@/hooks/useUserPrefs";
import { useAuth } from "@/hooks/useAuth";

/** Favoritar / ocultar / compartilhar olimpíadas. */
export function useOlympiadActions() {
  const { prefs, update } = useUserPrefs();
  const { user } = useAuth();

  const favorites = prefs.favorites ?? [];

  const isFavorite = useCallback((slug: string) => favorites.includes(slug), [favorites]);

  const toggleFavorite = useCallback(
    (slug: string) => {
      const set = new Set(favorites);
      const next = set.has(slug) ? (set.delete(slug), set) : set.add(slug);
      update({ favorites: [...next] });
      toast.success(set.has(slug) ? "Adicionada aos favoritos." : "Removida dos favoritos.");
    },
    [favorites, update],
  );

  const hide = useCallback(
    (slug: string) => {
      if (!user) {
        toast.error("Entre na sua conta para ocultar olimpíadas.");
        return;
      }
      const set = new Set(prefs.hiddenOlympiads ?? []);
      set.add(slug);
      update({ hiddenOlympiads: [...set] });
      toast.success("Olimpíada ocultada. Reexiba em Preferências.");
    },
    [prefs.hiddenOlympiads, update, user],
  );

  const share = useCallback(async (slug: string, title: string) => {
    const url = `${window.location.origin}/olympiads/${slug}`;
    try {
      if (navigator.share) {
        await navigator.share({ title, text: title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success("Link copiado!");
    } catch {
      /* cancelado pelo usuário */
    }
  }, []);

  return { favorites, isFavorite, toggleFavorite, hide, share, canHide: !!user };
}

/** Ordena com favoritas primeiro, preservando a ordem original nos empates. */
export function sortFavoritesFirst<T>(items: T[], slugOf: (item: T) => string, favorites: string[]): T[] {
  const fav = new Set(favorites);
  return items
    .map((item, i) => ({ item, i, fav: fav.has(slugOf(item)) ? 0 : 1 }))
    .sort((a, b) => a.fav - b.fav || a.i - b.i)
    .map((e) => e.item);
}

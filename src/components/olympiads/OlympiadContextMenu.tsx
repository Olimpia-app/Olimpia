import { Star, StarOff, Share2, EyeOff, Lock } from "lucide-react";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { useOlympiadActions } from "@/hooks/useOlympiadActions";
import type { Olympiad } from "@/data/types";

/**
 * Envolve um card de olimpíada com menu de opções
 * (clique com o botão direito no desktop, toque longo no mobile).
 */
export function OlympiadContextMenu({
  olympiad,
  children,
}: {
  olympiad: Olympiad;
  children: React.ReactNode;
}) {
  const { isFavorite, toggleFavorite, hide, share, canHide } = useOlympiadActions();
  const fav = isFavorite(olympiad.slug);

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
      <ContextMenuContent className="w-56">
        <ContextMenuLabel className="truncate">{olympiad.acronym}</ContextMenuLabel>
        <ContextMenuSeparator />
        <ContextMenuItem onSelect={() => toggleFavorite(olympiad.slug)}>
          {fav ? <StarOff className="mr-2 h-4 w-4" /> : <Star className="mr-2 h-4 w-4" />}
          {fav ? "Remover dos favoritos" : "Favoritar"}
        </ContextMenuItem>
        <ContextMenuItem onSelect={() => void share(olympiad.slug, `${olympiad.acronym} — ${olympiad.name}`)}>
          <Share2 className="mr-2 h-4 w-4" /> Compartilhar
        </ContextMenuItem>
        <ContextMenuItem
          disabled={!canHide}
          onSelect={() => hide(olympiad.slug)}
          className="text-destructive focus:text-destructive"
        >
          {canHide ? <EyeOff className="mr-2 h-4 w-4" /> : <Lock className="mr-2 h-4 w-4" />}
          {canHide ? "Ocultar" : "Ocultar (entre na conta)"}
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}

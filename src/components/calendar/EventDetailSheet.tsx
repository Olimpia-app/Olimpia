import { Link } from "@tanstack/react-router";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { CategoryBadge } from "@/components/olympiads/CategoryBadge";
import { OlympiadTimeline } from "@/components/olympiads/OlympiadTimeline";
import { useOlympiads } from "@/data/olympiadsRuntime";
import type { EventType } from "@/data/types";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  event: { slug: string; type: EventType; label: string; start: string; end?: string } | null;
}

export function EventDetailSheet({ open, onOpenChange, event }: Props) {
  const { bySlug } = useOlympiads();
  if (!event) return null;
  const o = bySlug[event.slug];
  if (!o) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg p-6 overflow-y-auto">
        <SheetHeader className="p-0 mb-4">
          <div className="mb-3">
            <CategoryBadge category={o.category} />
          </div>
          <SheetTitle className="text-2xl">{o.acronym}</SheetTitle>
          <SheetDescription>{o.name}</SheetDescription>
        </SheetHeader>

        <div className="space-y-4">
          <div>
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Cronograma
            </div>
            <OlympiadTimeline
              events={o.events}
              compact
              highlightKey={{ type: event.type, start: event.start }}
              categoryId={o.category}
            />
          </div>

          <Button asChild className="w-full">
            <Link to="/olympiads/$slug" params={{ slug: o.slug }}>
              Ver detalhes da olimpíada
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

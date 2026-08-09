import { Link } from "@tanstack/react-router";
import { CategoryBadge } from "@/components/olympiads/CategoryBadge";
import { categoryColorVar } from "@/data/categories";
import { useVisibleOlympiads } from "@/hooks/useVisibleOlympiads";
import { upcomingEventsFrom } from "@/data/events";
import { formatRange } from "@/lib/dates";

export function UpcomingTimeline() {
  const { list, bySlug } = useVisibleOlympiads();
  // Show all upcoming events (sorted by date) — was previously capped at 7.
  const events = upcomingEventsFrom(list, 500);
  if (events.length === 0) {
    return <div className="text-sm text-muted-foreground">Nenhum evento próximo.</div>;
  }
  return (
    <div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1 snap-x scrollbar-soft">
      {events.map((e, i) => {
        const o = bySlug[e.olympiad.slug] ?? e.olympiad;
        return (
          <Link
            key={`${e.olympiad.slug}-${i}`}
            to="/olympiads/$slug"
            params={{ slug: o.slug }}
            className="group min-w-[220px] snap-start rounded-2xl border border-border bg-card p-4 transition-all hover:-translate-y-0.5 hover:shadow-md"
          >
            <div
              className="h-1 w-12 rounded-full mb-3"
              style={{ backgroundColor: categoryColorVar(o.category) }}
            />
            <div className="text-xs font-medium text-muted-foreground">{formatRange(e.start, e.end)}</div>
            <div className="mt-1 text-base font-bold">{o.acronym}</div>
            <div className="text-xs text-muted-foreground line-clamp-1">{e.label}</div>
            <div className="mt-3">
              <CategoryBadge category={o.category} short />
            </div>
          </Link>
        );
      })}
    </div>
  );
}

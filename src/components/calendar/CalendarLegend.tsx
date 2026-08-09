import { CATEGORIES } from "@/data/categories";
import { CategoryBadge } from "@/components/olympiads/CategoryBadge";

export function CalendarLegend() {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">Legenda</div>
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <CategoryBadge key={c.id} category={c.id} short />
        ))}
      </div>
    </div>
  );
}

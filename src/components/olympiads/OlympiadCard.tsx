import { Link } from "@tanstack/react-router";
import { CalendarClock, DollarSign, Star } from "lucide-react";
import { StatusBadge } from "./StatusBadge";
import { OlympiadContextMenu } from "./OlympiadContextMenu";
import { useOlympiadActions } from "@/hooks/useOlympiadActions";
import { categoryColorVar } from "@/data/categories";
import type { Olympiad } from "@/data/types";
import { DISABLED_STATUSES } from "@/data/types";
import { deriveStatus, deriveSoonBadges, nextEventFor } from "@/data/events";
import { useSchoolState } from "@/hooks/useSchoolState";
import { useSchoolSettingsSync } from "@/hooks/useSchoolSettingsSync";
import { formatRange } from "@/lib/dates";
import { cn } from "@/lib/utils";

export function OlympiadCard({ olympiad }: { olympiad: Olympiad }) {
  const { getStatusOverride, state } = useSchoolState();
  const { isEnrolled } = useSchoolSettingsSync();
  const enrolled = isEnrolled(olympiad.slug);
  const status = deriveStatus(olympiad, {
    isEnrolled: enrolled,
    override: getStatusOverride(olympiad.slug),
  });
  const soon = deriveSoonBadges(olympiad, {
    isEnrolled: enrolled,
    thresholds: state.soonThresholds,
  });
  const next = nextEventFor(olympiad);
  const disabled = DISABLED_STATUSES.has(status);
  const { isFavorite } = useOlympiadActions();
  const fav = isFavorite(olympiad.slug);

  return (
    <OlympiadContextMenu olympiad={olympiad}>
    <Link
      to="/olympiads/$slug"
      params={{ slug: olympiad.slug }}
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl border border-border p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-elegant)] hover:border-foreground/10",
        disabled
          ? "bg-muted/60 dark:bg-muted/40 opacity-80 hover:opacity-100"
          : "bg-card",
      )}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: `radial-gradient(circle, color-mix(in oklab, ${categoryColorVar(olympiad.category)} 35%, transparent), transparent 70%)`,
        }}
      />
      <span
        aria-hidden
        className={cn(
          "absolute left-0 top-5 h-8 w-1 rounded-r transition-opacity",
          disabled && "opacity-50",
        )}
        style={{ backgroundColor: categoryColorVar(olympiad.category) }}
      />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className={cn("flex items-center gap-1.5 text-2xl font-bold tracking-tight", disabled ? "text-muted-foreground" : "text-foreground")}>
            {fav && <Star className="h-4 w-4 shrink-0 fill-amber-400 text-amber-400" aria-label="Favorita" />}
            <span className="truncate">{olympiad.acronym}</span>
          </div>
          <div className="mt-1 text-sm text-muted-foreground line-clamp-2">{olympiad.name}</div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <StatusBadge status={status} />
          {soon.map((k) => (
            <StatusBadge key={k} status={k} />
          ))}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2">
        {next && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <CalendarClock className="h-3.5 w-3.5" />
            <span className="font-medium text-foreground">{next.label.split(" — ")[0]}</span>
            <span>{formatRange(next.start, next.end)}</span>
          </div>
        )}
        {olympiad.hasFee && (
          <div className="flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400">
            <DollarSign className="h-3.5 w-3.5" />
            <span>Contém taxa de inscrição</span>
          </div>
        )}
      </div>
    </Link>
    </OlympiadContextMenu>
  );
}

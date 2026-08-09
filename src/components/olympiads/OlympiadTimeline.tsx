import { useMemo } from "react";
import { CheckCircle2, Clock } from "lucide-react";
import { EVENT_TYPE_LABEL, type EventType } from "@/data/types";
import { CATEGORY_BY_ID, type CategoryId } from "@/data/categories";
import {
  formatLong,
  formatMonth,
  formatRange,
  formatRangeMonths,
  isMonthOnly,
  isPast,
  isToday,
  parseIso,
  todayIso,
} from "@/lib/dates";

export interface TimelineEvent {
  type: EventType;
  label?: string;
  start: string;
  end?: string;
}

interface Props {
  events: TimelineEvent[];
  compact?: boolean;
  highlightType?: EventType;
  /** When provided, only the event matching BOTH type and start is highlighted. */
  highlightKey?: { type: EventType; start: string };
  /** Recolors the timeline using the category's color tokens. */
  categoryId?: CategoryId;
}

export function OlympiadTimeline({ events, compact = false, highlightType, highlightKey, categoryId }: Props) {
  const sorted = useMemo(
    () => [...events].sort((a, b) => a.start.localeCompare(b.start)),
    [events],
  );

  if (sorted.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
        Cronograma a ser divulgado.
      </div>
    );
  }

  const insFim = sorted.find((e) => e.type === "inscricoes_fim");
  const insOpen = !!insFim && !isMonthOnly(insFim.start) && !isPast(insFim.end ?? insFim.start);

  const today = todayIso();
  const todayTime = parseIso(today).getTime();

  const segmentProgress = (i: number) => {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (!b) return 0;
    if (isMonthOnly(a.start) || isMonthOnly(b.start)) {
      const aEnd = isMonthOnly(a.start) ? null : parseIso(a.end ?? a.start).getTime();
      if (aEnd != null && todayTime >= aEnd) return 1;
      return 0;
    }
    const aRef = parseIso(a.end ?? a.start).getTime();
    const bRef = parseIso(b.start).getTime();
    if (todayTime <= aRef) return 0;
    if (todayTime >= bRef) return 1;
    return (todayTime - aRef) / (bRef - aRef);
  };

  const colorStyle = categoryId
    ? ({
        ["--primary" as string]: `var(--cat-${CATEGORY_BY_ID[categoryId].token})`,
        ["--primary-foreground" as string]: `var(--cat-${CATEGORY_BY_ID[categoryId].token}-foreground)`,
      } as React.CSSProperties)
    : undefined;

  return (
    <div
      className={`rounded-2xl border border-border bg-card ${compact ? "p-3" : "p-4 sm:p-6"} shadow-[var(--shadow-elegant)]`}
      style={colorStyle}
    >
      <ol className="space-y-2">
        {sorted.map((e, i) => {
          const startIsMonth = isMonthOnly(e.start);
          const endIsMonth = e.end ? isMonthOnly(e.end) : false;

          const naturalPast = startIsMonth ? false : isPast(e.end ?? e.start);
          const keepActive = e.type === "inscricoes_inicio" && insOpen;
          const past = naturalPast && !keepActive;
          const isTodayEvent = startIsMonth ? false : isToday(e.start);
          // Only the open-registrations event is shown as "Aberto".
          // Any other event that lands on today shows the "Hoje" badge instead.
          const active = keepActive;
          const todayBadge = isTodayEvent && !active && !past;
          const highlighted = highlightKey
            ? e.type === highlightKey.type && e.start === highlightKey.start
            : highlightType
              ? e.type === highlightType
              : false;

          const dateText = startIsMonth || endIsMonth
            ? (e.end ? formatRangeMonths(e.start, e.end) : formatMonth(e.start))
            : (e.end ? formatRange(e.start, e.end) : formatLong(e.start));

          const pct = segmentProgress(i);
          const isLast = i === sorted.length - 1;

          const dotInner = past
            ? "bg-primary/70 border-primary/60"
            : active
              ? "bg-primary border-primary timeline-dot-active"
              : isTodayEvent
                ? "bg-primary border-primary"
                : "bg-card border-primary/40";

          const labelStyles = past
            ? "text-muted-foreground"
            : active
              ? "text-primary"
              : "text-foreground";

          return (
            <li key={i} className="grid grid-cols-[24px_1fr] gap-3">
              <div className="relative flex flex-col items-center">
                <span
                  className={`relative z-10 mt-3 h-3 w-3 rounded-full border-2 shrink-0 transition-colors ${dotInner}`}
                />
                {!isLast && (
                  <div className="relative w-[3px] flex-1 my-1 rounded-full bg-border overflow-hidden">
                    <div
                      className="absolute inset-x-0 top-0 rounded-full bg-gradient-to-b from-primary to-primary/70 transition-[height] duration-500 ease-out"
                      style={{ height: `${Math.round(pct * 100)}%` }}
                    />
                  </div>
                )}
              </div>

              <div
                className={`mb-2 rounded-xl border p-3 transition-colors ${
                  highlighted
                    ? "border-primary bg-primary/10 ring-2 ring-primary/30"
                    : active
                      ? "border-primary/40 bg-primary/5"
                      : isTodayEvent
                        ? "border-primary/30 bg-primary/5"
                        : past
                          ? "border-border/60 bg-muted/30"
                          : "border-border bg-background"
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`text-sm font-semibold ${labelStyles}`}>
                    {e.label ?? EVENT_TYPE_LABEL[e.type]}
                  </span>
                  {active && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
                      <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                      Aberto
                    </span>
                  )}
                  {todayBadge && (
                    <span className="inline-flex items-center rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary-foreground">
                      Hoje
                    </span>
                  )}
                  {past && <CheckCircle2 className="h-4 w-4 text-muted-foreground/60" />}
                  {!past && !active && !isTodayEvent && (
                    <Clock className="h-3.5 w-3.5 text-muted-foreground/50" />
                  )}
                </div>
                <div className={`mt-1 text-xs ${past ? "text-muted-foreground/70" : "text-muted-foreground"}`}>
                  {dateText}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
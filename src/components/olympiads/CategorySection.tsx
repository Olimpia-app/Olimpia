import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { CATEGORY_BY_ID, categoryColorVar, type CategoryId } from "@/data/categories";
import type { Olympiad } from "@/data/types";
import { DISABLED_STATUSES } from "@/data/types";
import { OlympiadCard } from "./OlympiadCard";
import { deriveStatus } from "@/data/events";
import { useSchoolState } from "@/hooks/useSchoolState";
import { useSchoolSettingsSync } from "@/hooks/useSchoolSettingsSync";
import { cn } from "@/lib/utils";
import { RevealOnScroll } from "@/components/RevealOnScroll";

const ACCORDION_LS_KEY = "olimpia:category-accordion:v1";

function readOpen(category: CategoryId): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = window.localStorage.getItem(ACCORDION_LS_KEY);
    if (!raw) return true;
    const map = JSON.parse(raw) as Record<string, boolean>;
    return map[category] ?? true;
  } catch { return true; }
}
function writeOpen(category: CategoryId, value: boolean) {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(ACCORDION_LS_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    map[category] = value;
    window.localStorage.setItem(ACCORDION_LS_KEY, JSON.stringify(map));
  } catch { /* ignore */ }
}

export function CategorySection({ category, olympiads }: { category: CategoryId; olympiads: Olympiad[] }) {
  const [open, setOpen] = useState<boolean>(() => readOpen(category));
  useEffect(() => { writeOpen(category, open); }, [category, open]);
  const { getStatusOverride } = useSchoolState();
  const { isEnrolled } = useSchoolSettingsSync();

  if (olympiads.length === 0) return null;
  const cat = CATEGORY_BY_ID[category];
  const Icon = cat.icon;

  const active: Olympiad[] = [];
  const inactive: Olympiad[] = [];
  for (const o of olympiads) {
    const s = deriveStatus(o, {
      isEnrolled: isEnrolled(o.slug),
      override: getStatusOverride(o.slug),
    });
    (DISABLED_STATUSES.has(s) ? inactive : active).push(o);
  }

  return (
    <section className="space-y-4">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="relative flex w-full items-center gap-3 rounded-3xl border border-border/70 bg-card/60 backdrop-blur px-5 py-3.5 overflow-hidden text-left transition-colors hover:bg-card/80"
        style={{
          backgroundImage: `linear-gradient(90deg, color-mix(in oklab, ${categoryColorVar(category)} 10%, transparent), transparent 60%)`,
        }}
      >
        <span
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full shadow-sm aspect-square"
          style={{
            backgroundColor: `color-mix(in oklab, ${categoryColorVar(category)} 16%, transparent)`,
            color: categoryColorVar(category),
          }}
        >
          <Icon className="h-4 w-4" />
        </span>
        <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-foreground">{cat.label}</h2>
        <div className="h-px flex-1 bg-border" />
        <span
          className="inline-flex items-center justify-center rounded-full px-2.5 py-0.5 text-xs font-semibold"
          style={{
            backgroundColor: `color-mix(in oklab, ${categoryColorVar(category)} 14%, transparent)`,
            color: categoryColorVar(category),
          }}
        >
          {olympiads.length}
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 text-muted-foreground transition-transform duration-200",
            open ? "rotate-180" : "rotate-0",
          )}
        />
      </button>

      {open && (
        <div className="space-y-4">
          {active.length > 0 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {active.map((o, i) => (
                <RevealOnScroll key={o.slug} delay={i * 40}>
                  <OlympiadCard olympiad={o} />
                </RevealOnScroll>
              ))}
            </div>
          )}
          {inactive.length > 0 && (
            <>
              {active.length > 0 && (
                <div className="flex items-center gap-3 pt-2">
                  <div className="h-px flex-1 bg-border/70" />
                  <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                    Indisponíveis ou a definir
                  </span>
                  <div className="h-px flex-1 bg-border/70" />
                </div>
              )}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {inactive.map((o, i) => (
                  <RevealOnScroll key={o.slug} delay={i * 40}>
                    <OlympiadCard olympiad={o} />
                  </RevealOnScroll>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}

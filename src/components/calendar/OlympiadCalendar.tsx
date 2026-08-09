import { useMemo, useRef, useState, useEffect } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import listPlugin from "@fullcalendar/list";
import interactionPlugin from "@fullcalendar/interaction";
import ptBrLocale from "@fullcalendar/core/locales/pt-br";
import type { EventClickArg, EventInput } from "@fullcalendar/core";
import { useVisibleOlympiads } from "@/hooks/useVisibleOlympiads";
import { EVENT_TYPE_GROUP, EVENT_TYPE_LABEL, type EventType } from "@/data/types";
import { CATEGORIES, CATEGORY_BY_ID, type CategoryId } from "@/data/categories";
import { addOneDayIso } from "@/lib/dates";
import { useSchoolSettingsSync } from "@/hooks/useSchoolSettingsSync";
import { useOlympiadActions } from "@/hooks/useOlympiadActions";
import { cssColorToRgb, generateCalendarPdf, type PdfCalendarEvent } from "@/lib/calendarPdf";
import { Printer } from "lucide-react";

export interface CalendarFilters {
  categories: Set<CategoryId>;
  groups: Set<"inscricoes" | "provas" | "resultados" | "outro">;
  enrolledOnly: boolean;
  audiences: Set<"Fundamental I" | "Fundamental II" | "Ensino Médio">;
  search: string;
  hideFee: boolean;
}

interface Props {
  filters: CalendarFilters;
  onEventClick: (info: { slug: string; type: EventType; label: string; start: string; end?: string }) => void;
}

export function OlympiadCalendar({ filters, onEventClick }: Props) {
  const calRef = useRef<FullCalendar | null>(null);
  const { isEnrolled } = useSchoolSettingsSync();
  const { isFavorite } = useOlympiadActions();
  const [view, setView] = useState<"dayGridMonth" | "timeGridWeek" | "timeGridDay" | "listMonth">("dayGridMonth");
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());

  const { list: OLYMPIADS } = useVisibleOlympiads();

  const events: EventInput[] = useMemo(() => {
    const out: EventInput[] = [];
    const q = filters.search.trim().toLowerCase();
    for (const o of OLYMPIADS) {
      if (!filters.categories.has(o.category)) continue;
      if (filters.enrolledOnly && !isEnrolled(o.slug)) continue;
      if (filters.hideFee && o.hasFee) continue;
      if (filters.audiences.size > 0) {
        const aud = o.audience ?? [];
        const hit = aud.length === 0 || aud.some((a) => filters.audiences.has(a as never));
        if (!hit) continue;
      }
      if (q) {
        const hay = [o.acronym, o.name, o.organizer ?? "", ...(o.subjects ?? [])].join(" ").toLowerCase();
        if (!hay.includes(q)) continue;
      }
      for (let i = 0; i < o.events.length; i++) {
        const e = o.events[i];
        if (!filters.groups.has(EVENT_TYPE_GROUP[e.type])) continue;
        const cat = CATEGORY_BY_ID[o.category];
        const fav = isFavorite(o.slug);
        out.push({
          id: `${o.slug}-${i}`,
          title: `${fav ? "★ " : ""}${o.acronym} — ${e.label ?? EVENT_TYPE_LABEL[e.type]}`,
          start: e.start,
          end: e.end ? addOneDayIso(e.end) : undefined,
          allDay: true,
          backgroundColor: `var(--cat-${cat.token})`,
          borderColor: `var(--cat-${cat.token})`,
          textColor: `var(--cat-${cat.token}-foreground)`,
          extendedProps: {
            slug: o.slug,
            acronym: o.acronym,
            category: o.category,
            fav: fav ? 0 : 1,
            type: e.type,
            label: e.label ?? EVENT_TYPE_LABEL[e.type],
            origStart: e.start,
            origEnd: e.end,
          },
        });
      }
    }
    return out;
  }, [filters, isEnrolled, OLYMPIADS, isFavorite]);

  const handlePrint = () => {
    const styles = getComputedStyle(document.documentElement);
    const colorOf = (id: CategoryId): [number, number, number] =>
      cssColorToRgb(styles.getPropertyValue(`--cat-${CATEGORY_BY_ID[id].token}`).trim());
    const pdfEvents: PdfCalendarEvent[] = events.map((ev) => {
      const p = ev.extendedProps as {
        acronym: string; category: CategoryId; label: string; origStart: string; origEnd?: string;
      };
      return {
        acronym: p.acronym,
        label: p.label,
        categoryId: p.category,
        categoryLabel: CATEGORY_BY_ID[p.category].label,
        start: p.origStart,
        end: p.origEnd,
        color: colorOf(p.category),
      };
    });
    generateCalendarPdf({
      monthDate: currentDate,
      events: pdfEvents,
      categories: CATEGORIES.map((c) => ({ id: c.id, label: c.label, color: colorOf(c.id) })),
    });
  };

  const handleClick = (arg: EventClickArg) => {
    const p = arg.event.extendedProps as {
      slug: string;
      type: EventType;
      label: string;
      origStart: string;
      origEnd?: string;
    };
    onEventClick({ slug: p.slug, type: p.type, label: p.label, start: p.origStart, end: p.origEnd });
  };

  useEffect(() => {
    const api = calRef.current?.getApi();
    if (api && api.view.type !== view) api.changeView(view);
  }, [view]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <ViewButton active={view === "dayGridMonth"} onClick={() => setView("dayGridMonth")}>
          Mês
        </ViewButton>
        <ViewButton active={view === "timeGridWeek"} onClick={() => setView("timeGridWeek")}>
          Semana
        </ViewButton>
        <ViewButton active={view === "timeGridDay"} onClick={() => setView("timeGridDay")}>
          Dia
        </ViewButton>
        <ViewButton active={view === "listMonth"} onClick={() => setView("listMonth")}>
          Agenda
        </ViewButton>
        <button
          type="button"
          onClick={handlePrint}
          className="ml-auto inline-flex items-center gap-2 rounded-md border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
        >
          <Printer className="h-4 w-4" />
          Imprimir PDF
        </button>
      </div>
      <div className="rounded-3xl border border-border bg-card p-3 sm:p-5 fc-rounded">
        <FullCalendar
          ref={calRef}
          plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          initialDate={new Date()}
          locale={ptBrLocale}
          firstDay={0}
          height="auto"
          headerToolbar={{
            left: "prev,next today",
            center: "title",
            right: "",
          }}
          buttonText={{ today: "Hoje" }}
          events={events}
          eventOrder="fav,start,title"
          datesSet={(arg) => setCurrentDate(arg.view.currentStart)}
          eventClick={handleClick}
          dayMaxEventRows={3}
          displayEventTime={false}
          allDaySlot={true}
          allDayText="Dia todo"
          noEventsContent="Nenhum evento neste período."
        />
      </div>
    </div>
  );
}

function ViewButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        "rounded-md border px-3 py-1.5 text-sm font-medium transition-colors " +
        (active
          ? "bg-primary text-primary-foreground border-primary"
          : "bg-card text-foreground border-border hover:bg-accent")
      }
    >
      {children}
    </button>
  );
}

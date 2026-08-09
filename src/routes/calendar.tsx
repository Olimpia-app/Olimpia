import { useMemo, useState, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { OlympiadCalendar, type CalendarFilters as Filters } from "@/components/calendar/OlympiadCalendar";
import { CalendarFilters } from "@/components/calendar/CalendarFilters";
import { EventDetailSheet } from "@/components/calendar/EventDetailSheet";
import { CATEGORIES } from "@/data/categories";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import type { EventType } from "@/data/types";

export const Route = createFileRoute("/calendar")({
  component: CalendarPage,
});

function CalendarPage() {
  useEffect(() => {
    document.title = "Calendário 2026 — Olímpia";
  }, []);
  
  const [filters, setFilters] = useState<Filters>(() => ({
    categories: new Set(CATEGORIES.map((c) => c.id)),
    groups: new Set(["inscricoes", "provas", "resultados", "outro"]),
    enrolledOnly: false,
    audiences: new Set(),
    search: "",
    hideFee: false,
  }));

  const [sheetEvent, setSheetEvent] = useState<{
    slug: string; type: EventType; label: string; start: string; end?: string;
  } | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const sidebar = useMemo(
    () => (
      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar olimpíada…"
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            className="pl-9"
          />
        </div>
        <CalendarFilters filters={filters} onChange={setFilters} />
      </div>
    ),
    [filters],
  );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Calendário 2026</h1>
        <p className="text-muted-foreground">
          Inscrições, provas, resultados e premiações de todas as olimpíadas — organizadas por categoria.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6">
        <aside className="lg:sticky lg:top-20 lg:self-start">{sidebar}</aside>
        <div>
          <OlympiadCalendar
            filters={filters}
            onEventClick={(ev) => {
              setSheetEvent(ev);
              setSheetOpen(true);
            }}
          />
        </div>
      </div>

      <EventDetailSheet open={sheetOpen} onOpenChange={setSheetOpen} event={sheetEvent} />
    </div>
  );
}

import { Link } from "@tanstack/react-router";
import { CalendarClock, GraduationCap, ScrollText } from "lucide-react";
import { eventsThisWeekFrom, deriveStatus } from "@/data/events";
import { useVisibleOlympiads } from "@/hooks/useVisibleOlympiads";
import { useSchoolState } from "@/hooks/useSchoolState";
import { useSchoolSettingsSync } from "@/hooks/useSchoolSettingsSync";
import { useAuth } from "@/hooks/useAuth";

export function SummaryCards() {
  const { profile } = useAuth();
  const { getStatusOverride } = useSchoolState();
  const sync = useSchoolSettingsSync();
  const { list: OLYMPIADS } = useVisibleOlympiads();

  const weekCount = eventsThisWeekFrom(OLYMPIADS).length;

  const openRegistrations = OLYMPIADS.filter((o) => {
    const s = deriveStatus(o, { isEnrolled: sync.isEnrolled(o.slug), override: getStatusOverride(o.slug) });
    return s === "inscricoes_abertas";
  }).length;

  const enrolledCount = OLYMPIADS.filter((o) => sync.isEnrolled(o.slug)).length;

  // Decide label of the third card based on viewer
  // - escola/professor (or admin editing a school) → "Escola inscrita"
  // - guest or aluno-sem-escola → "Estou inscrito" (using local enrollment)
  const isSchoolView = sync.source === "remote";
  const enrolledLabel = isSchoolView ? "Escola inscrita" : "Estou inscrito";
  const enrolledHint = isSchoolView
    ? "Olimpíadas que a escola participa"
    : "Olimpíadas que você participa";

  // Hide third card entirely when nothing is enrolled
  const showEnrolled = enrolledCount > 0;

  type Card = {
    label: string; value: number; hint: string;
    icon: typeof CalendarClock; accent: string;
    to?: string; search?: Record<string, string>;
  };
  const cards: Card[] = [
    {
      label: "Eventos esta semana",
      value: weekCount,
      hint: "Eventos entre domingo e sábado",
      icon: CalendarClock,
      accent: "from-primary/15 to-primary/0",
      to: "/calendar",
    },
    {
      label: "Inscrições abertas",
      value: openRegistrations,
      hint: "Olimpíadas com prazo em aberto",
      icon: ScrollText,
      accent: "from-emerald-500/15 to-emerald-500/0",
      to: "/olympiads",
      search: { status: "inscricoes_abertas" },
    },
    ...(showEnrolled
      ? [{
          label: enrolledLabel,
          value: enrolledCount,
          hint: enrolledHint,
          icon: GraduationCap,
          accent: "from-violet-500/15 to-violet-500/0",
          to: "/olympiads",
          search: { status: "escola_inscrita" },
        } as Card]
      : []),
  ];

  void profile;

  return (
    <div className={`grid grid-cols-1 gap-4 ${cards.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
      {cards.map((c) => {
        const inner = (
          <>
            <div className={`absolute inset-0 bg-gradient-to-br ${c.accent} pointer-events-none`} />
            <div className="relative">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {c.label}
                </span>
                <c.icon className="h-4 w-4 text-muted-foreground" />
              </div>
              <div className="mt-3 text-4xl font-bold tracking-tight">{c.value}</div>
              <div className="mt-1 text-xs text-muted-foreground">{c.hint}</div>
            </div>
          </>
        );
        const cls = "relative block overflow-hidden rounded-2xl border border-border bg-card p-5 transition-all hover:shadow-md hover:-translate-y-0.5";
        if (c.to) {
          return (
            <Link key={c.label} to={c.to} search={c.search as never} className={cls}>
              {inner}
            </Link>
          );
        }
        return (
          <div key={c.label} className={cls}>{inner}</div>
        );
      })}
    </div>
  );
}

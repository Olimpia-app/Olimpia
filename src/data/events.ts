import { OLYMPIADS } from "@/data/olympiads";
import {
  EVENT_TYPE_LABEL,
  type EventType,
  type Olympiad,
  type StatusKey,
  type SoonKey,
  type SoonThresholds,
  DEFAULT_SOON_THRESHOLDS,
} from "@/data/types";
import { isFuture, isPast, parseIso, todayIso } from "@/lib/dates";

export interface FlatEvent {
  olympiad: Olympiad;
  type: EventType;
  label: string;
  start: string;
  end?: string;
}

export function allEventsFrom(list: Olympiad[]): FlatEvent[] {
  const out: FlatEvent[] = [];
  for (const o of list) {
    for (const e of o.events) {
      out.push({
        olympiad: o,
        type: e.type,
        label: e.label ?? EVENT_TYPE_LABEL[e.type],
        start: e.start,
        end: e.end,
      });
    }
  }
  return out.sort((a, b) => a.start.localeCompare(b.start));
}

export function allEvents(): FlatEvent[] {
  return allEventsFrom(OLYMPIADS);
}

export function upcomingEventsFrom(
  list: Olympiad[],
  limit = 7,
  enrolledOnly = false,
  isEnrolled?: (slug: string) => boolean,
): FlatEvent[] {
  const today = todayIso();
  return allEventsFrom(list)
    .filter((e) => (e.end ?? e.start) >= today)
    .filter((e) => (enrolledOnly && isEnrolled ? isEnrolled(e.olympiad.slug) : true))
    .slice(0, limit);
}

export function upcomingEvents(limit = 7, enrolledOnly = false, isEnrolled?: (slug: string) => boolean): FlatEvent[] {
  return upcomingEventsFrom(OLYMPIADS, limit, enrolledOnly, isEnrolled);
}

export function eventsThisWeekFrom(list: Olympiad[]): FlatEvent[] {
  const today = new Date();
  const day = today.getDay();
  const start = new Date(today);
  start.setDate(today.getDate() - day);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  const toIso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const s = toIso(start);
  const e = toIso(end);
  return allEventsFrom(list).filter((ev) => {
    const a = ev.start;
    const b = ev.end ?? ev.start;
    return !(b < s || a > e);
  });
}

export function eventsThisWeek(): FlatEvent[] {
  return eventsThisWeekFrom(OLYMPIADS);
}

export function nextEventFor(olympiad: Olympiad): FlatEvent | undefined {
  const today = todayIso();
  for (const e of olympiad.events) {
    if ((e.end ?? e.start) >= today) {
      return {
        olympiad,
        type: e.type,
        label: e.label ?? EVENT_TYPE_LABEL[e.type],
        start: e.start,
        end: e.end,
      };
    }
  }
  return undefined;
}

const STATUS_LABEL: Record<StatusKey, string> = {
  inscricoes_abertas: "Inscrições abertas",
  inscricoes_encerradas: "Inscrições encerradas",
  inscricoes_em_breve: "Inscrições em breve",
  perto_do_fim_das_inscricoes: "Inscrições encerrando",
  escola_inscrita: "Escola inscrita",
  provas_em_breve: "Provas em breve",
  resultados_em_breve: "Resultados em breve",
  em_andamento: "Em andamento",
  encerrada: "Concluída",
  a_definir: "A definir",
  a_definir_confirmada: "A definir (confirmada)",
  a_definir_2026_2: "2026.2 — a definir",
  a_definir_2027: "Inscrições encerradas",
  a_confirmar: "A definir",
};

export function statusLabel(s: StatusKey): string {
  return STATUS_LABEL[s];
}

function daysUntil(s: string): number {
  return (parseIso(s).getTime() - parseIso(todayIso()).getTime()) / 86400000;
}

/**
 * Derive a status for the olympiad given an enrollment flag.
 * Priority: explicit override > defaultStatus > date-derived.
 *
 * Date logic:
 *  - all events past -> encerrada
 *  - resultados within 10 days -> resultados_em_breve
 *  - prova within 10 days -> provas_em_breve
 *  - inscrições encerradas + não inscrita -> inscricoes_encerradas
 *  - inscrições não abertas ainda -> inscricoes_em_breve
 *  - caso contrário -> escola_inscrita ou inscricoes_abertas
 */
export function deriveStatus(o: Olympiad, opts: { isEnrolled: boolean; override?: StatusKey | "" }): StatusKey {
  if (opts.override) return opts.override;
  if (o.defaultStatus) {
    // Allow enrolled flag to lift a default of "inscricoes_abertas" into "escola_inscrita"
    if (o.defaultStatus === "inscricoes_abertas" && opts.isEnrolled) return "escola_inscrita";
    return o.defaultStatus;
  }

  if (o.events.length === 0) return "a_definir";

  const allEnd = (e: { start: string; end?: string }) => e.end ?? e.start;
  const allPast = o.events.every((e) => isPast(allEnd(e)));
  if (allPast) return opts.isEnrolled ? "encerrada" : "inscricoes_encerradas";

  // Inscrições
  const insClose = o.events.find((e) => e.type === "inscricoes_fim");
  const insOpen = o.events.find((e) => e.type === "inscricoes_inicio");

  if (insOpen && isFuture(insOpen.start)) return "inscricoes_em_breve";

  if (insClose && isPast(insClose.start)) {
    if (opts.isEnrolled) return "escola_inscrita";
    return "inscricoes_encerradas";
  }

  if (opts.isEnrolled) return "escola_inscrita";
  return "inscricoes_abertas";
}

/**
 * Compute time-based "soon" badges to display alongside the base status.
 * Each badge has its own configurable day threshold; "off" hides it.
 * Inscription-related soon badges are hidden when the school is already enrolled.
 */
export function deriveSoonBadges(
  o: Olympiad,
  opts: { isEnrolled: boolean; thresholds?: SoonThresholds },
): SoonKey[] {
  const th = opts.thresholds ?? DEFAULT_SOON_THRESHOLDS;
  const out: SoonKey[] = [];
  if (o.events.length === 0) return out;

  const allEnd = (e: { start: string; end?: string }) => e.end ?? e.start;

  const within = (date: string, key: SoonKey) => {
    const t = th[key];
    if (t === "off") return false;
    const d = daysUntil(date);
    return d >= 0 && d <= t;
  };

  const insOpen = o.events.find((e) => e.type === "inscricoes_inicio");
  const insClose = o.events.find((e) => e.type === "inscricoes_fim");

  if (!opts.isEnrolled) {
    if (insOpen && isFuture(insOpen.start) && within(insOpen.start, "inscricoes_em_breve")) {
      out.push("inscricoes_em_breve");
    }

    if (
      insClose &&
      !isPast(insClose.start) &&
      within(insClose.start, "perto_do_fim_das_inscricoes") &&
      (!insOpen || !isFuture(insOpen.start))
    ) {
      out.push("perto_do_fim_das_inscricoes");
    }
  }

  const nextProva = o.events.find(
    (e) => (e.type === "prova_1" || e.type === "prova_2" || e.type === "prova_3") && !isPast(allEnd(e)),
  );
  if (nextProva && within(nextProva.start, "provas_em_breve")) {
    out.push("provas_em_breve");
  }

  const nextResultado = o.events.find(
    (e) => (e.type === "resultados" || e.type === "premiacao") && !isPast(allEnd(e)),
  );
  if (nextResultado && within(nextResultado.start, "resultados_em_breve")) {
    out.push("resultados_em_breve");
  }

  return out;
}

/** Date helpers — all dates are 2026 unless otherwise noted. */

const MONTHS_PT = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

export function isoMonth(year: number, month: number): string {
  const m = String(month).padStart(2, "0");
  return `${year}-${m}`;
}

export function isMonthOnly(s: string): boolean {
  // Detecta se uma data é apenas mês (YYYY-MM) sem dia (YYYY-MM-DD)
  return !!s && s.split("-").length === 2;
}

export function formatMonth(s: string): string {
  // Formata apenas o mês "março"
  if (!s) return "";
  const parts = s.split("-");
  const month = parseInt(parts[1], 10) - 1;
  return MONTHS_PT[month];
}

export function formatRangeMonths(start: string, end?: string): string {
  // Formata range de meses: "março a junho"
  if (!end || end === start) return formatMonth(start);
  
  const startMonth = parseInt(start.split("-")[1], 10) - 1;
  const endMonth = parseInt(end.split("-")[1], 10) - 1;
  
  return `${MONTHS_PT[startMonth]} a ${MONTHS_PT[endMonth]}`;
}

export function iso(year: number, month: number, day: number): string {
  const m = String(month).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

export function parseIso(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function formatShort(s: string): string {
  const d = parseIso(s);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function formatLong(s: string): string {
  const d = parseIso(s);
  return `${d.getDate()} de ${MONTHS_PT[d.getMonth()]} de ${d.getFullYear()}`;
}

export function formatRange(start: string, end?: string): string {
  if (!end || end === start) return formatShort(start);
  const a = parseIso(start);
  const b = parseIso(end);
  if (a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear()) {
    return `${String(a.getDate()).padStart(2, "0")}–${String(b.getDate()).padStart(2, "0")}/${String(a.getMonth() + 1).padStart(2, "0")}`;
  }
  return `${formatShort(start)} – ${formatShort(end)}`;
}

export function todayIso(): string {
  const d = new Date();
  return iso(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

/** Compare ISO dates lexicographically (works because format is YYYY-MM-DD). */
export function isPast(s: string): boolean {
  return s < todayIso();
}
export function isToday(s: string): boolean {
  return s === todayIso();
}
export function isFuture(s: string): boolean {
  return s > todayIso();
}

/** Add one day to an ISO date (used to make FullCalendar end-exclusive). */
export function addOneDayIso(s: string): string {
  const d = parseIso(s);
  d.setDate(d.getDate() + 1);
  return iso(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

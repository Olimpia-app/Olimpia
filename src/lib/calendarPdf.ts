import { jsPDF } from "jspdf";

export interface PdfCalendarEvent {
  acronym: string;
  label: string;
  categoryId: string;
  categoryLabel: string;
  /** ISO yyyy-mm-dd (inclusive) */
  start: string;
  /** ISO yyyy-mm-dd (inclusive) */
  end?: string;
  color: [number, number, number];
}

export interface PdfCategory {
  id: string;
  label: string;
  color: [number, number, number];
}

const MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];
const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function iso(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function ddmm(isoDate: string) {
  const [, m, d] = isoDate.split("-");
  return `${d}/${m}`;
}
function eachDay(start: string, end?: string): string[] {
  const out: string[] = [];
  const s = new Date(`${start}T12:00:00`);
  const e = new Date(`${end ?? start}T12:00:00`);
  for (let d = new Date(s); d <= e; d.setDate(d.getDate() + 1)) out.push(iso(d));
  return out;
}

/** Gera e baixa um PDF do mês com grade visual, faixas coloridas e legenda por área. */
export function generateCalendarPdf(opts: {
  monthDate: Date;
  events: PdfCalendarEvent[];
  categories: PdfCategory[];
  fileName?: string;
}) {
  const { monthDate, events, categories } = opts;
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  const PW = 210;
  const M = 14;
  const CW = PW - M * 2;

  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const lead = first.getDay();
  const weeks = Math.ceil((lead + daysInMonth) / 7);

  // ---------- Header ----------
  doc.setFillColor(99, 91, 255);
  doc.rect(0, 0, PW, 26, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text(`${MONTHS[month]} de ${year}`, M, 13);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("Olímpia — Calendário de Olimpíadas Científicas", M, 20);

  // ---------- Grid ----------
  let y = 34;
  const colW = CW / 7;
  const rowH = Math.min(30, (250 - y) / weeks);

  doc.setFontSize(8);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(110, 110, 125);
  for (let i = 0; i < 7; i++) {
    doc.text(WEEKDAYS[i], M + colW * i + colW / 2, y, { align: "center" });
  }
  y += 3;

  const byDay = new Map<string, PdfCalendarEvent[]>();
  for (const ev of events) {
    for (const d of eachDay(ev.start, ev.end)) {
      if (!byDay.has(d)) byDay.set(d, []);
      byDay.get(d)!.push(ev);
    }
  }

  const todayIso = iso(new Date());
  for (let w = 0; w < weeks; w++) {
    for (let c = 0; c < 7; c++) {
      const dayNum = w * 7 + c - lead + 1;
      const x = M + colW * c;
      const cy = y + rowH * w;
      const inMonth = dayNum >= 1 && dayNum <= daysInMonth;

      doc.setDrawColor(226, 226, 234);
      doc.setLineWidth(0.2);
      if (!inMonth) {
        doc.setFillColor(249, 249, 252);
        doc.roundedRect(x + 0.6, cy + 0.6, colW - 1.2, rowH - 1.2, 1.6, 1.6, "FD");
        continue;
      }
      const dIso = `${year}-${String(month + 1).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
      const isToday = dIso === todayIso;
      doc.setFillColor(isToday ? 238 : 255, isToday ? 240 : 255, isToday ? 255 : 255);
      doc.roundedRect(x + 0.6, cy + 0.6, colW - 1.2, rowH - 1.2, 1.6, 1.6, "FD");

      doc.setFont("helvetica", isToday ? "bold" : "normal");
      doc.setFontSize(8);
      doc.setTextColor(isToday ? 70 : 40, isToday ? 70 : 40, isToday ? 200 : 55);
      doc.text(String(dayNum), x + 2.4, cy + 4.6);

      const dayEvents = (byDay.get(dIso) ?? []).slice(0, 4);
      let by = cy + 6.4;
      const barH = 3.4;
      for (const ev of dayEvents) {
        if (by + barH > cy + rowH - 1.4) break;
        doc.setFillColor(...ev.color);
        doc.roundedRect(x + 1.8, by, colW - 3.6, barH, 0.8, 0.8, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(5.2);
        const label = doc.splitTextToSize(ev.acronym, colW - 5)[0] as string;
        doc.text(label, x + 2.6, by + 2.4);
        by += barH + 0.9;
      }
      const extra = (byDay.get(dIso) ?? []).length - dayEvents.length;
      if (extra > 0 && by + 3 < cy + rowH) {
        doc.setTextColor(130, 130, 145);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(5.2);
        doc.text(`+${extra}`, x + 2.6, by + 2.4);
      }
    }
  }

  // ---------- Legend + event list ----------
  let ly = y + rowH * weeks + 8;
  const ensureSpace = (needed: number) => {
    if (ly + needed > 283) {
      doc.addPage();
      ly = 20;
    }
  };

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(30, 30, 45);
  ensureSpace(10);
  doc.text("Legenda e eventos do mês", M, ly);
  ly += 6;

  const monthPrefix = `${year}-${String(month + 1).padStart(2, "0")}`;
  const inMonthEvents = events
    .filter((e) => eachDay(e.start, e.end).some((d) => d.startsWith(monthPrefix)))
    .sort((a, b) => a.start.localeCompare(b.start));

  for (const cat of categories) {
    const list = inMonthEvents.filter((e) => e.categoryId === cat.id);
    if (list.length === 0) continue;
    ensureSpace(12);
    doc.setFillColor(...cat.color);
    doc.roundedRect(M, ly - 3.2, 4, 4, 1, 1, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(...cat.color);
    doc.text(cat.label, M + 6, ly);
    ly += 4.6;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.4);
    doc.setTextColor(60, 60, 72);
    for (const ev of list) {
      ensureSpace(6);
      const range = ev.end && ev.end !== ev.start ? `${ddmm(ev.start)}–${ddmm(ev.end)}` : ddmm(ev.start);
      const line = `${range} — ${ev.label} ${ev.acronym}`;
      const wrapped = doc.splitTextToSize(line, CW - 8) as string[];
      doc.setFillColor(...cat.color);
      doc.circle(M + 2.4, ly - 1.1, 0.8, "F");
      doc.text(wrapped, M + 6, ly);
      ly += 4.2 * wrapped.length;
    }
    ly += 2.6;
  }

  if (inMonthEvents.length === 0) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(120, 120, 135);
    doc.text("Nenhum evento neste mês com os filtros atuais.", M, ly);
  }

  // ---------- Footer ----------
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(150, 150, 160);
    doc.text(
      `Gerado em ${new Date().toLocaleDateString("pt-BR")} • Olímpia • página ${p}/${pages}`,
      PW / 2,
      291,
      { align: "center" },
    );
  }

  doc.save(opts.fileName ?? `calendario-${monthPrefix}.pdf`);
}

/** Converte qualquer cor CSS (oklch, var resolvida, hex…) em RGB usando canvas. */
export function cssColorToRgb(color: string, fallback: [number, number, number] = [120, 120, 130]): [number, number, number] {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return fallback;
    ctx.fillStyle = "#000";
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    return [r, g, b];
  } catch {
    return fallback;
  }
}

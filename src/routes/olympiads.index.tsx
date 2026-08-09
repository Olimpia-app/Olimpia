import { useMemo, useState, useEffect } from "react";
import { createFileRoute, useSearch } from "@tanstack/react-router";
import { Search, SlidersHorizontal } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CATEGORIES, type CategoryId } from "@/data/categories";
import { useVisibleOlympiads } from "@/hooks/useVisibleOlympiads";
import { CATEGORY_BY_ID } from "@/data/categories";
import { CategorySection } from "@/components/olympiads/CategorySection";
import { deriveStatus } from "@/data/events";
import { useSchoolState } from "@/hooks/useSchoolState";
import { useSchoolSettingsSync } from "@/hooks/useSchoolSettingsSync";
import { AdminFabs } from "@/components/admin/AdminFabs";
import { useOlympiadActions } from "@/hooks/useOlympiadActions";
import type { Olympiad } from "@/data/types";
import { DISABLED_STATUSES } from "@/data/types";

type SearchSchema = { status?: string };
export const Route = createFileRoute("/olympiads/")({
  validateSearch: (s: Record<string, unknown>): SearchSchema => ({
    status: typeof s.status === "string" ? s.status : undefined,
  }),
  component: OlympiadsPage,
});

const AUDIENCES = ["Fundamental I", "Fundamental II", "Ensino Médio"] as const;

type StatusFilter = "all" | "escola_inscrita" | "nao_inscrita" | "inscricoes_abertas" | "favoritas";

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Todos os status" },
  { value: "favoritas", label: "Somente favoritas" },
  { value: "escola_inscrita", label: "Escola inscrita" },
  { value: "nao_inscrita", label: "Não inscrita" },
  { value: "inscricoes_abertas", label: "Inscrições abertas" },
];

type SortKey = "deadline_closest" | "alpha" | "deadline_farthest";

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "deadline_closest", label: "Inscrições fechando antes" },
  { value: "alpha", label: "Ordem alfabética" },
  { value: "deadline_farthest", label: "Inscrições fechando depois" },
];

function getInscricoesFimIso(o: Olympiad): string | null {
  const ev = o.events.find((e) => e.type === "inscricoes_fim");
  if (!ev) return null;
  return ev.end ?? ev.start;
}

function OlympiadsPage() {
  useEffect(() => {
    document.title = "Olimpíadas — Olímpia";
  }, []);

  const urlSearch = useSearch({ from: "/olympiads/" }) as SearchSchema;
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<CategoryId | "all">("all");
  const [audienceFilter, setAudienceFilter] = useState<(typeof AUDIENCES)[number] | "all">("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(() => {
    const s = urlSearch.status;
    return s === "escola_inscrita" || s === "nao_inscrita" || s === "inscricoes_abertas" || s === "favoritas"
      ? s
      : "all";
  });
  const [sortKey, setSortKey] = useState<SortKey>("deadline_closest");
  const [filtersOpen, setFiltersOpen] = useState(false);
  useEffect(() => {
    const s = urlSearch.status;
    if (s === "escola_inscrita" || s === "nao_inscrita" || s === "inscricoes_abertas" || s === "favoritas") {
      setStatusFilter(s);
      setFiltersOpen(true);
    }
  }, [urlSearch.status]);
  const activeFilterCount =
    (categoryFilter !== "all" ? 1 : 0) +
    (audienceFilter !== "all" ? 1 : 0) +
    (statusFilter !== "all" ? 1 : 0) +
    (sortKey !== "deadline_closest" ? 1 : 0);
  const { getStatusOverride } = useSchoolState();
  const { isEnrolled } = useSchoolSettingsSync();
  const { list: OLYMPIADS } = useVisibleOlympiads();
  const { isFavorite } = useOlympiadActions();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const qDateMatch = /\d/.test(q);
    return OLYMPIADS.filter((o) => {
      if (categoryFilter !== "all" && o.category !== categoryFilter) return false;
      if (audienceFilter !== "all" && !(o.audience ?? []).includes(audienceFilter)) return false;
      if (q) {
        const catLabel = CATEGORY_BY_ID[o.category]?.label ?? "";
        const haystack = [
          o.acronym, o.name, o.organizer ?? "",
          ...(o.subjects ?? []), ...(o.audience ?? []),
          catLabel,
        ].join(" ").toLowerCase();
        let matched = haystack.includes(q);
        if (!matched && qDateMatch) {
          matched = o.events.some((e) => {
            const s = (e.start ?? "").toLowerCase();
            const en = (e.end ?? "").toLowerCase();
            if (s.includes(q) || en.includes(q)) return true;
            // also match dd/mm/yyyy or dd/mm
            const fmt = (iso: string) => {
              const [y, m, d] = iso.split("-");
              return d && m && y ? `${d}/${m}/${y} ${d}/${m}` : "";
            };
            return (fmt(e.start) + " " + fmt(e.end ?? "")).toLowerCase().includes(q);
          });
        }
        if (!matched) return false;
      }

      if (statusFilter !== "all") {
        if (statusFilter === "favoritas") return isFavorite(o.slug);
        const enrolled = isEnrolled(o.slug);
        const status = deriveStatus(o, { isEnrolled: enrolled, override: getStatusOverride(o.slug) });
        if (statusFilter === "escola_inscrita" && !enrolled) return false;
        if (statusFilter === "nao_inscrita" && enrolled) return false;
        if (statusFilter === "inscricoes_abertas" && status !== "inscricoes_abertas") return false;
      }
      return true;
    });
  }, [OLYMPIADS, search, categoryFilter, audienceFilter, statusFilter, isEnrolled, getStatusOverride, isFavorite]);

  const isDisabledFor = (o: Olympiad) => {
    const status = deriveStatus(o, {
      isEnrolled: isEnrolled(o.slug),
      override: getStatusOverride(o.slug),
    });
    return DISABLED_STATUSES.has(status);
  };

  const sortOlympiads = (list: Olympiad[]): Olympiad[] => {
    const arr = [...list];
    const today = new Date().toISOString().slice(0, 10);
    const FAR = "9999-12-31";
    const cmpAlpha = (a: Olympiad, b: Olympiad) =>
      a.acronym.localeCompare(b.acronym, "pt-BR", { sensitivity: "base" });
    const cmpDeadline = (a: Olympiad, b: Olympiad) => {
      const da = getInscricoesFimIso(a);
      const db = getInscricoesFimIso(b);
      const ea = !da || da < today ? FAR : da;
      const eb = !db || db < today ? FAR : db;
      return ea.localeCompare(eb);
    };
    const base = arr.sort((a, b) => {
      if (sortKey === "alpha") return cmpAlpha(a, b);
      const cmp = cmpDeadline(a, b);
      return sortKey === "deadline_closest" ? cmp : -cmp;
    });
    // Favoritas primeiro; cards indisponíveis (cinza) sempre por último.
    return base.sort(
      (a, b) =>
        Number(isDisabledFor(a)) - Number(isDisabledFor(b)) ||
        Number(isFavorite(b.slug)) - Number(isFavorite(a.slug)),
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 space-y-8 animate-fade-in-up">
      <header className="space-y-2">
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">Olimpíadas</h1>
        <p className="text-muted-foreground text-[15px]">
          {OLYMPIADS.length} olimpíadas organizadas em {CATEGORIES.length} categorias.
        </p>
      </header>

      <div className="rounded-2xl border border-[var(--hairline)] bg-card/60 backdrop-blur-sm p-2 shadow-[var(--shadow-soft)]">
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome, organizadora, área, data…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-10 border-transparent bg-transparent hover:bg-muted/50 focus-visible:bg-background transition-colors"
            />
          </div>
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            aria-expanded={filtersOpen}
            aria-label="Filtros"
            className="btn-glow-hover relative inline-flex h-10 items-center gap-2 rounded-md bg-brand-gradient px-3.5 text-sm font-medium text-white shadow-sm transition-[filter,transform] hover:brightness-110"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span className="hidden sm:inline">Filtros</span>
            {activeFilterCount > 0 && (
              <span className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white/25 px-1.5 text-[11px] font-semibold">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>
        {filtersOpen && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-1.5 pt-2 animate-fade-in-up">
            <Select value={categoryFilter} onValueChange={(v) => setCategoryFilter(v as CategoryId | "all")}>
              <SelectTrigger className="h-10 border-transparent bg-transparent hover:bg-muted/50 transition-colors">
                <SelectValue placeholder="Categoria" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as categorias</SelectItem>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.shortLabel}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={audienceFilter} onValueChange={(v) => setAudienceFilter(v as (typeof AUDIENCES)[number] | "all")}>
              <SelectTrigger className="h-10 border-transparent bg-transparent hover:bg-muted/50 transition-colors">
                <SelectValue placeholder="Ano escolar" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os anos</SelectItem>
                {AUDIENCES.map((a) => (
                  <SelectItem key={a} value={a}>{a}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
              <SelectTrigger className="h-10 border-transparent bg-transparent hover:bg-muted/50 transition-colors">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((s) => (
                  <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={sortKey} onValueChange={(v) => setSortKey(v as SortKey)}>
              <SelectTrigger className="h-10 border-transparent bg-transparent hover:bg-muted/50 transition-colors">
                <SelectValue placeholder="Ordenar" />
              </SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map((s) => (
                  <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>


      <div className="space-y-10">
        {CATEGORIES.map((c) => (
          <CategorySection
            key={c.id}
            category={c.id}
            olympiads={sortOlympiads(filtered.filter((o) => o.category === c.id))}
          />
        ))}
        {filtered.length === 0 && (
          <div className="text-center py-16 text-muted-foreground">
            Nenhuma olimpíada encontrada com esses filtros.
          </div>
        )}
      </div>
      <AdminFabs mode="list" />
    </div>
  );
}

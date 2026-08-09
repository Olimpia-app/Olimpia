import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CATEGORIES, CATEGORY_BY_ID } from "@/data/categories";
import { useOlympiads } from "@/data/olympiadsRuntime";
import { useSchoolState } from "@/hooks/useSchoolState";
import { useSchoolSettingsSync } from "@/hooks/useSchoolSettingsSync";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CategoryBadge } from "@/components/olympiads/CategoryBadge";
import { statusLabel } from "@/data/events";
import type { SoonKey, SoonThreshold, StatusKey } from "@/data/types";
import { SOON_LABEL, SOON_THRESHOLD_OPTIONS } from "@/data/types";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/settings")({
  component: SettingsPage,
});

const STATUSES: StatusKey[] = [
  "inscricoes_abertas",
  "inscricoes_encerradas",
  "escola_inscrita",
  "em_andamento",
  "encerrada",
  "a_definir",
  "a_definir_confirmada",
  "a_definir_2026_2",
  "a_definir_2027",
  "a_confirmar",
];

const SOON_KEYS: SoonKey[] = [
  "inscricoes_em_breve",
  "perto_do_fim_das_inscricoes",
  "provas_em_breve",
  "resultados_em_breve",
];

interface SchoolOption {
  id: string;
  name: string;
  city: string;
  state: string;
}

function AdminSchoolSelector({ value, onChange }: { value: string | null; onChange: (id: string | null) => void }) {
  const [schools, setSchools] = useState<SchoolOption[]>([]);
  useEffect(() => {
    supabase.from("schools").select("id, name, city, state").order("name").then(({ data }) => {
      setSchools((data ?? []) as SchoolOption[]);
    });
  }, []);
  return (
    <div className="rounded-2xl border border-border bg-card p-4 flex flex-wrap items-center gap-3">
      <div className="text-sm font-semibold">Editando escola:</div>
      <Select value={value ?? "__none"} onValueChange={(v) => onChange(v === "__none" ? null : v)}>
        <SelectTrigger className="w-full sm:w-[320px]"><SelectValue placeholder="Selecione uma escola" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="__none">— Selecione —</SelectItem>
          {schools.map((s) => (
            <SelectItem key={s.id} value={s.id}>{s.name} ({s.city}/{s.state})</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function SettingsPage() {
  useEffect(() => {
    document.title = "Ajustes — Olímpia";
  }, []);
  
  const { profile } = useAuth();
  const { list: OLYMPIADS } = useOlympiads();
  const local = useSchoolState();
  const sync = useSchoolSettingsSync();

  // Students linked to a school don't have access to settings — managed by the school.
  if (profile?.role === "aluno" && profile?.school_id) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-3">
        <h1 className="text-2xl font-bold tracking-tight">Ajustes gerenciados pela sua escola</h1>
        <p className="text-muted-foreground">
          Como você está vinculado a uma escola, as inscrições e preferências são definidas pela escola/professores.
        </p>
      </div>
    );
  }

  const isEnrolled = sync.isEnrolled;
  const setEnrolled = sync.setEnrolled;

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Ajustes</h1>
        <p className="text-muted-foreground">
          {sync.source === "remote"
            ? "Inscrições da escola sincronizadas com a nuvem — visíveis para todos os usuários ligados a esta escola."
            : "Marque as olimpíadas que você quer acompanhar. As alterações são salvas localmente neste navegador e ficam visíveis apenas para você."}
        </p>
      </header>

      {profile?.role === "admin" && (
        <AdminSchoolSelector value={sync.schoolId} onChange={(id) => sync.setActiveSchoolId?.(id)} />
      )}

      {sync.readOnly && sync.readOnlyReason && (
        <div className="rounded-xl border border-dashed border-border bg-muted/30 p-4 text-sm text-muted-foreground">
          {sync.readOnlyReason}
        </div>
      )}

      <section className="space-y-3">
        <header className="space-y-1">
          <h2 className="text-xl font-semibold tracking-tight">Avisos por tempo</h2>
          <p className="text-sm text-muted-foreground">
            Configure quando cada aviso temporal aparece nos cards. Preferência pessoal (salva neste navegador).
          </p>
        </header>
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          {SOON_KEYS.map((k, i) => {
            const current = local.state.soonThresholds[k];
            const value = current === "off" ? "off" : String(current);
            return (
              <div
                key={k}
                className={`grid grid-cols-1 sm:grid-cols-[1fr_220px] gap-4 items-center p-4 ${
                  i > 0 ? "border-t border-border" : ""
                }`}
              >
                <div className="min-w-0">
                  <div className="font-semibold">{SOON_LABEL[k]}</div>
                  <div className="text-sm text-muted-foreground">
                    Mostrar quando o evento estiver dentro do período escolhido.
                  </div>
                </div>
                <Select
                  value={value}
                  onValueChange={(v) => {
                    const next: SoonThreshold = v === "off" ? "off" : Number(v);
                    local.setSoonThreshold(k, next);
                  }}
                >
                  <SelectTrigger className="w-full sm:w-[220px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SOON_THRESHOLD_OPTIONS.map((opt) => (
                      <SelectItem key={String(opt.value)} value={String(opt.value)}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            );
          })}
        </div>
      </section>

      <div className="space-y-10">
        {CATEGORIES.map((c) => {
          const list = OLYMPIADS.filter((o) => o.category === c.id);
          return (
            <section key={c.id} className="space-y-3">
              <header className="flex items-center gap-3">
                <CategoryBadge category={c.id} variant="solid" />
                <div className="h-px flex-1 bg-border" />
                <span className="text-xs text-muted-foreground">{list.length}</span>
              </header>
              <div className="rounded-2xl border border-border bg-card overflow-hidden">
                {list.map((o, i) => {
                  const enrolled = isEnrolled(o.slug);
                  const override = local.getStatusOverride(o.slug);
                  return (
                    <div
                      key={o.slug}
                      className={`grid grid-cols-1 sm:grid-cols-[1fr_auto_220px] gap-4 items-center p-4 ${
                        i > 0 ? "border-t border-border" : ""
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-semibold">{o.acronym}</div>
                        <div className="text-sm text-muted-foreground line-clamp-1">{o.name}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Switch
                          id={`enrolled-${o.slug}`}
                          checked={enrolled}
                          disabled={sync.readOnly}
                          onCheckedChange={(v) => setEnrolled(o.slug, !!v)}
                        />
                        <label htmlFor={`enrolled-${o.slug}`} className="text-sm cursor-pointer select-none">
                          Escola inscrita
                        </label>
                      </div>
                      <Select
                        value={override || "__auto"}
                        onValueChange={(v) => local.setStatusOverride(o.slug, v === "__auto" ? "" : (v as StatusKey))}
                      >
                        <SelectTrigger className="w-full sm:w-[220px]">
                          <SelectValue placeholder="Status automático" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__auto">Status automático</SelectItem>
                          {STATUSES.map((s) => (
                            <SelectItem key={s} value={s}>{statusLabel(s)}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

void CATEGORY_BY_ID;

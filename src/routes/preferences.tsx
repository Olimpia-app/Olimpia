import { useEffect, useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Eye, EyeOff, Paintbrush, RotateCcw, SlidersHorizontal } from "lucide-react";
import { useUserPrefs, applyUserPrefsToDocument, DEFAULT_PREFS } from "@/hooks/useUserPrefs";
import { useOlympiads } from "@/data/olympiadsRuntime";
import { CATEGORIES, CATEGORY_BY_ID, categoryColorVar } from "@/data/categories";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

/** Degradês da marca — aplicam-se ao logo, botões, navegação e destaques. */
const GRADIENT_PRESETS: { label: string; from: string | null; to: string | null }[] = [
  { label: "Azul → Roxo (padrão)", from: null, to: null },
  { label: "Roxo → Rosa", from: "#7c3aed", to: "#db2777" },
  { label: "Verde → Ciano", from: "#12a150", to: "#0891b2" },
  { label: "Laranja → Vermelho", from: "#f97316", to: "#dc2626" },
  { label: "Ciano → Azul", from: "#06b6d4", to: "#2563eb" },
  { label: "Grafite", from: "#3f3f46", to: "#18181b" },
];

function gradientCss(from: string | null, to: string | null) {
  if (!from) return "linear-gradient(135deg, oklch(0.62 0.19 258), oklch(0.58 0.20 295))";
  return `linear-gradient(135deg, ${from}, ${to ?? from})`;
}

export const Route = createFileRoute("/preferences")({
  component: PreferencesPage,
});

function PreferencesPage() {
  useEffect(() => {
    document.title = "Configurações — Olímpia";
  }, []);

  const { prefs, update, reset } = useUserPrefs();
  const { list } = useOlympiads();

  useEffect(() => {
    applyUserPrefsToDocument(prefs);
  }, [prefs]);

  const byCategory = useMemo(() => {
    const m: Record<string, typeof list> = {};
    for (const o of list) (m[o.category] = m[o.category] ?? []).push(o);
    return m;
  }, [list]);

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 space-y-10">
      <header className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">Configurações pessoais</h1>
        <p className="text-sm text-muted-foreground">
          Preferências individuais sincronizadas com a sua conta. Personalize o degradê, as cores das áreas,
          oculte olimpíadas e ajuste a interface.
        </p>
      </header>

      <section className="rounded-2xl border border-border bg-card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Paintbrush className="h-4 w-4 text-primary" />
          <h2 className="text-base font-semibold">Degradê da marca</h2>
        </div>
        <p className="text-sm text-muted-foreground">
          Define as duas cores do degradê usado no logo, botões, navegação e destaques.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {GRADIENT_PRESETS.map((p) => {
            const selected = (prefs.accent ?? null) === p.from && (prefs.accentTo ?? null) === p.to;
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => update({ accent: p.from, accentTo: p.to })}
                className={`flex items-center gap-2 rounded-xl border p-2 text-left text-xs sm:text-sm transition-all ${
                  selected
                    ? "border-foreground ring-2 ring-foreground/15"
                    : "border-border hover:border-foreground/40"
                }`}
              >
                <span
                  className="h-8 w-8 shrink-0 rounded-lg"
                  style={{ backgroundImage: gradientCss(p.from, p.to) }}
                />
                <span className="min-w-0 truncate">{p.label}</span>
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-end gap-4 pt-1">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Cor inicial</Label>
            <Input
              type="color"
              value={prefs.accent ?? "#3b6ef5"}
              onChange={(e) => update({ accent: e.target.value, accentTo: prefs.accentTo ?? e.target.value })}
              className="h-9 w-14 p-1"
              aria-label="Cor inicial do degradê"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Cor final</Label>
            <Input
              type="color"
              value={prefs.accentTo ?? prefs.accent ?? "#7c3aed"}
              onChange={(e) => update({ accentTo: e.target.value, accent: prefs.accent ?? e.target.value })}
              className="h-9 w-14 p-1"
              aria-label="Cor final do degradê"
            />
          </div>
          <div
            className="h-9 flex-1 min-w-[140px] rounded-lg border border-border"
            style={{ backgroundImage: gradientCss(prefs.accent, prefs.accentTo) }}
            aria-hidden
          />
          {(prefs.accent || prefs.accentTo) && (
            <Button variant="ghost" size="sm" onClick={() => update({ accent: null, accentTo: null })}>
              <RotateCcw className="mr-1 h-4 w-4" /> Padrão
            </Button>
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">Cores das áreas do conhecimento</h2>
            <p className="text-sm text-muted-foreground">
              Aplica nos cards, badges, cronogramas e no calendário.
            </p>
          </div>
          {Object.keys(prefs.categoryColors).length > 0 && (
            <Button variant="ghost" size="sm" onClick={() => update({ categoryColors: {} })}>
              <RotateCcw className="mr-1 h-4 w-4" /> Restaurar
            </Button>
          )}
        </div>
        <ul className="divide-y divide-border rounded-xl border border-border overflow-hidden">
          {CATEGORIES.map((c) => {
            const custom = prefs.categoryColors[c.id] ?? "";
            return (
              <li key={c.id} className="flex items-center justify-between gap-3 p-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="h-6 w-6 shrink-0 rounded-full"
                    style={{ backgroundColor: categoryColorVar(c.id) }}
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{c.label}</div>
                    <div className="text-xs text-muted-foreground">{c.shortLabel}</div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Input
                    type="color"
                    value={custom || "#4f7ef7"}
                    onChange={(e) =>
                      update({ categoryColors: { ...prefs.categoryColors, [c.id]: e.target.value } })
                    }
                    className="h-8 w-12 p-1"
                    aria-label={`Cor de ${c.shortLabel}`}
                  />
                  {custom && (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8"
                      onClick={() => {
                        const { [c.id]: _drop, ...rest } = prefs.categoryColors;
                        update({ categoryColors: rest });
                      }}
                      aria-label="Limpar cor"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-primary" />
          <h2 className="text-base font-semibold">Interface</h2>
        </div>
        <div className="space-y-3 divide-y divide-border">
          <div className="flex items-center justify-between pb-3">
            <div>
              <Label htmlFor="compact" className="text-sm font-medium">Modo compacto</Label>
              <div className="text-xs text-muted-foreground">Reduz espaçamentos e tamanhos.</div>
            </div>
            <Switch id="compact" checked={prefs.compact} onCheckedChange={(v) => update({ compact: !!v })} />
          </div>
          <div className="flex items-center justify-between pt-3">
            <div>
              <Label htmlFor="hide-fees" className="text-sm font-medium">Ocultar valores de inscrição</Label>
              <div className="text-xs text-muted-foreground">Esconde indicadores monetários nos cards.</div>
            </div>
            <Switch id="hide-fees" checked={prefs.hideFees} onCheckedChange={(v) => update({ hideFees: !!v })} />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">Olimpíadas visíveis</h2>
            <p className="text-sm text-muted-foreground">
              Oculte olimpíadas que você não acompanha.
            </p>
          </div>
          {prefs.hiddenOlympiads.length > 0 && (
            <Button variant="ghost" size="sm" onClick={() => update({ hiddenOlympiads: [] })}>
              <RotateCcw className="mr-1 h-4 w-4" /> Restaurar
            </Button>
          )}
        </div>
        <div className="space-y-6">
          {CATEGORIES.map((c) => {
            const items = byCategory[c.id] ?? [];
            if (items.length === 0) return null;
            return (
              <div key={c.id} className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: categoryColorVar(c.id) }} />
                  <h3 className="text-sm font-semibold">{CATEGORY_BY_ID[c.id].label}</h3>
                </div>
                <ul className="divide-y divide-border rounded-xl border border-border overflow-hidden">
                  {items.map((o) => {
                    const hidden = prefs.hiddenOlympiads.includes(o.slug);
                    return (
                      <li key={o.slug} className="flex items-center justify-between gap-3 p-3">
                        <div className="min-w-0">
                          <div className="font-medium text-sm">{o.acronym}</div>
                          <div className="text-xs text-muted-foreground truncate">{o.name}</div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8"
                            onClick={() => {
                              const next = hidden
                                ? prefs.hiddenOlympiads.filter((s) => s !== o.slug)
                                : [...prefs.hiddenOlympiads, o.slug];
                              update({ hiddenOlympiads: next });
                            }}
                            aria-label={hidden ? "Mostrar" : "Ocultar"}
                          >
                            {hidden ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </Button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-destructive/30 bg-destructive/5 p-5 space-y-2">
        <h2 className="text-base font-semibold">Restaurar padrões</h2>
        <p className="text-sm text-muted-foreground">Remove todas as suas configurações pessoais deste navegador.</p>
        <Button
          variant="destructive"
          onClick={() => {
            reset();
            applyUserPrefsToDocument(DEFAULT_PREFS);
            toast.success("Configurações restauradas.");
          }}
        >
          Restaurar tudo
        </Button>
      </section>
    </div>
  );
}

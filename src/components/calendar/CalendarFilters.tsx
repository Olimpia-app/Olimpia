import { CATEGORIES, type CategoryId } from "@/data/categories";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { CategoryBadge } from "@/components/olympiads/CategoryBadge";
import type { CalendarFilters as Filters } from "./OlympiadCalendar";
import { ALL_LEVELS, type AudienceLevel } from "@/hooks/useVisibleOlympiads";

type Group = "inscricoes" | "provas" | "resultados" | "outro";
const GROUP_LABEL: Record<Group, string> = {
  inscricoes: "Inscrições",
  provas: "Provas",
  resultados: "Resultados",
  outro: "Outros",
};

interface Props {
  filters: Filters;
  onChange: (f: Filters) => void;
}

export function CalendarFilters({ filters, onChange }: Props) {
  const toggleCategory = (id: CategoryId) => {
    const next = new Set(filters.categories);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onChange({ ...filters, categories: next });
  };
  const toggleGroup = (g: Group) => {
    const next = new Set(filters.groups);
    if (next.has(g)) next.delete(g);
    else next.add(g);
    onChange({ ...filters, groups: next });
  };
  const toggleAudience = (a: AudienceLevel) => {
    const next = new Set(filters.audiences);
    if (next.has(a)) next.delete(a);
    else next.add(a);
    onChange({ ...filters, audiences: next });
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-4 space-y-4">
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Categorias</div>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => {
            const active = filters.categories.has(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => toggleCategory(c.id)}
                className={
                  "rounded-full transition-opacity " + (active ? "opacity-100" : "opacity-40 hover:opacity-70")
                }
                aria-pressed={active}
              >
                <CategoryBadge category={c.id} short variant={active ? "solid" : "soft"} />
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Tipo de evento</div>
        <div className="flex flex-wrap gap-3">
          {(Object.keys(GROUP_LABEL) as Group[]).map((g) => (
            <label key={g} className="flex items-center gap-2 text-sm cursor-pointer">
              <Checkbox
                checked={filters.groups.has(g)}
                onCheckedChange={() => toggleGroup(g)}
                id={`grp-${g}`}
              />
              <span>{GROUP_LABEL[g]}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-border">
        <Label htmlFor="enrolled" className="text-sm">
          Apenas olimpíadas em que a escola está inscrita
        </Label>
        <Switch
          id="enrolled"
          checked={filters.enrolledOnly}
          onCheckedChange={(v) => onChange({ ...filters, enrolledOnly: !!v })}
        />
      </div>

      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Nível</div>
        <div className="flex flex-wrap gap-3">
          {ALL_LEVELS.map((a) => (
            <label key={a} className="flex items-center gap-2 text-sm cursor-pointer">
              <Checkbox
                checked={filters.audiences.has(a)}
                onCheckedChange={() => toggleAudience(a)}
                id={`aud-${a}`}
              />
              <span>{a}</span>
            </label>
          ))}
        </div>
        <p className="mt-1 text-[11px] text-muted-foreground">Sem seleção = todos os níveis.</p>
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-border">
        <Label htmlFor="hide-fee" className="text-sm">
          Ocultar olimpíadas com taxa de inscrição
        </Label>
        <Switch
          id="hide-fee"
          checked={filters.hideFee}
          onCheckedChange={(v) => onChange({ ...filters, hideFee: !!v })}
        />
      </div>
    </div>
  );
}

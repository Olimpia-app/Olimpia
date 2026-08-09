import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { useOlympiads } from "@/data/olympiadsRuntime";
import { CATEGORIES, CATEGORY_BY_ID, categoryColorVar } from "@/data/categories";

interface PartRow {
  olympiad_slug: string;
  participants_count: number;
}

export function ParticipationChart({ schoolId }: { schoolId: string | null }) {
  const { list } = useOlympiads();
  const bySlug = useMemo(() => Object.fromEntries(list.map((o) => [o.slug, o])), [list]);

  const { data } = useQuery({
    queryKey: ["school-participation", schoolId],
    enabled: !!schoolId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("school_olympiad_participation")
        .select("olympiad_slug, participants_count")
        .eq("school_id", schoolId!);
      if (error) throw error;
      return (data ?? []) as PartRow[];
    },
  });

  const chartData = useMemo(() => {
    const counts: Record<string, number> = Object.fromEntries(CATEGORIES.map((c) => [c.id, 0]));
    for (const row of data ?? []) {
      const oly = bySlug[row.olympiad_slug];
      if (!oly) continue;
      counts[oly.category] = (counts[oly.category] ?? 0) + (row.participants_count || 0);
    }
    return CATEGORIES.map((c) => ({
      id: c.id,
      label: c.shortLabel,
      value: counts[c.id] ?? 0,
      color: categoryColorVar(c.id),
    }));
  }, [data, bySlug]);

  const total = chartData.reduce((s, r) => s + r.value, 0);

  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold">Áreas mais participadas</h3>
          <p className="text-xs text-muted-foreground">Total de alunos por área (todas as olimpíadas)</p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold tabular-nums">{total}</div>
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Participações</div>
        </div>
      </div>
      <div className="h-64 w-full">
        {total === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            Nenhuma participação registrada ainda.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} interval={0} angle={-12} textAnchor="end" height={50} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
              <Tooltip
                cursor={{ fill: "var(--color-muted)", opacity: 0.4 }}
                contentStyle={{
                  background: "var(--color-popover)",
                  border: "1px solid var(--color-border)",
                  borderRadius: 8,
                  fontSize: 12,
                }}
                formatter={(v: number) => [`${v} alunos`, "Participações"]}
                labelFormatter={(l) => String(l)}
              />
              <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                {chartData.map((entry) => (
                  <Cell key={entry.id} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
      <div className="flex flex-wrap gap-2 pt-1">
        {CATEGORIES.map((c) => {
          const value = chartData.find((d) => d.id === c.id)?.value ?? 0;
          if (value === 0) return null;
          return (
            <span
              key={c.id}
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-0.5 text-xs"
              style={{ color: categoryColorVar(c.id) }}
            >
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: categoryColorVar(c.id) }} />
              {CATEGORY_BY_ID[c.id].shortLabel}: <strong className="tabular-nums">{value}</strong>
            </span>
          );
        })}
      </div>
    </div>
  );
}

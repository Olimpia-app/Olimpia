import { useMemo } from "react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, Cell,
  PieChart, Pie,
} from "recharts";
import { Medal, Trophy, Sparkles } from "lucide-react";

export type MedalKind = "ouro" | "prata" | "bronze" | "merito" | "mencao";

export const MEDAL_ORDER: MedalKind[] = ["ouro", "prata", "bronze", "merito", "mencao"];
export const MEDAL_LABEL: Record<MedalKind, string> = {
  ouro: "Ouro",
  prata: "Prata",
  bronze: "Bronze",
  merito: "Mérito",
  mencao: "Menção",
};
export const MEDAL_COLOR: Record<MedalKind, string> = {
  ouro: "#d4af37",
  prata: "#b8bcc4",
  bronze: "#cd7f32",
  merito: "var(--color-primary)",
  mencao: "var(--color-muted-foreground)",
};

interface Row {
  olympiad_slug: string;
  medal: MedalKind;
  year: number;
}

const tooltipStyle = {
  background: "var(--color-popover)",
  border: "1px solid var(--color-border)",
  borderRadius: 10,
  fontSize: 12,
} as const;

export function AchievementsCharts({
  rows,
  bySlug,
}: {
  rows: Row[];
  bySlug: Record<string, { acronym?: string; name?: string } | undefined>;
}) {
  const byYear = useMemo(() => {
    const map = new Map<number, Record<string, number>>();
    for (const r of rows) {
      const entry = map.get(r.year) ?? {};
      entry[r.medal] = (entry[r.medal] ?? 0) + 1;
      map.set(r.year, entry);
    }
    return Array.from(map.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([year, counts]) => ({ year: String(year), ...counts }));
  }, [rows]);

  const byMedal = useMemo(
    () =>
      MEDAL_ORDER.map((m) => ({
        id: m,
        name: MEDAL_LABEL[m],
        value: rows.filter((r) => r.medal === m).length,
      })).filter((d) => d.value > 0),
    [rows],
  );

  const topOlympiads = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of rows) map.set(r.olympiad_slug, (map.get(r.olympiad_slug) ?? 0) + 1);
    return Array.from(map.entries())
      .map(([slug, value]) => ({
        slug,
        label: bySlug[slug]?.acronym ?? bySlug[slug]?.name ?? slug,
        value,
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [rows, bySlug]);

  if (rows.length === 0) return null;

  const golds = rows.filter((r) => r.medal === "ouro").length;
  const years = new Set(rows.map((r) => r.year)).size;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat icon={Trophy} label="Conquistas" value={rows.length} />
        <Stat icon={Medal} label="Medalhas de ouro" value={golds} />
        <Stat icon={Sparkles} label="Anos com premiação" value={years} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-5">
          <h3 className="text-sm font-semibold">Conquistas por ano</h3>
          <p className="text-xs text-muted-foreground">Distribuição de medalhas ao longo do tempo</p>
          <div className="mt-3 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byYear} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <XAxis dataKey="year" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
                <Tooltip cursor={{ fill: "var(--color-muted)", opacity: 0.35 }} contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {MEDAL_ORDER.map((m, i) => (
                  <Bar
                    key={m}
                    dataKey={m}
                    name={MEDAL_LABEL[m]}
                    stackId="a"
                    fill={MEDAL_COLOR[m]}
                    radius={i === MEDAL_ORDER.length - 1 ? [8, 8, 0, 0] : undefined}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <h3 className="text-sm font-semibold">Tipos de premiação</h3>
          <p className="text-xs text-muted-foreground">Proporção entre medalhas e menções</p>
          <div className="mt-3 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={byMedal} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={3} stroke="var(--color-card)">
                  {byMedal.map((d) => (
                    <Cell key={d.id} fill={MEDAL_COLOR[d.id]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5">
        <h3 className="text-sm font-semibold">Olimpíadas com mais conquistas</h3>
        <div className="mt-3 h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={topOlympiads} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
              <YAxis type="category" dataKey="label" width={90} tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
              <Tooltip cursor={{ fill: "var(--color-muted)", opacity: 0.35 }} contentStyle={tooltipStyle} />
              <Bar dataKey="value" name="Conquistas" fill="var(--color-primary)" radius={[0, 8, 8, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4">
      <span className="grid aspect-square h-10 w-10 place-items-center rounded-full bg-primary/10 text-primary">
        <Icon className="h-5 w-5" />
      </span>
      <div>
        <div className="text-2xl font-bold tabular-nums leading-none">{value}</div>
        <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</div>
      </div>
    </div>
  );
}
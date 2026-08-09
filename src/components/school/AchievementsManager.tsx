import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Award, Plus, Trash2, Pencil } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useOlympiads } from "@/data/olympiadsRuntime";
import { AchievementsCharts } from "@/components/school/AchievementsCharts";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";

type Medal = "ouro" | "prata" | "bronze" | "merito" | "mencao";

const MEDAL_META: Record<Medal, { label: string; color: string }> = {
  ouro: { label: "Ouro", color: "#d4af37" },
  prata: { label: "Prata", color: "#c0c0c0" },
  bronze: { label: "Bronze", color: "#cd7f32" },
  merito: { label: "Mérito", color: "var(--color-primary)" },
  mencao: { label: "Menção honrosa", color: "var(--color-muted-foreground)" },
};

interface AchievementRow {
  id: string;
  school_id: string;
  olympiad_slug: string;
  student_name: string | null;
  medal: Medal;
  year: number;
  notes: string | null;
}

interface ParticipationRow {
  olympiad_slug: string;
  participants_count: number;
  year: number;
}

export function AchievementsManager({ schoolId }: { schoolId: string }) {
  const qc = useQueryClient();
  const { user } = useAuth();
  const { list } = useOlympiads();
  const bySlug = useMemo(() => Object.fromEntries(list.map((o) => [o.slug, o])), [list]);

  const [editing, setEditing] = useState<AchievementRow | null>(null);
  const [creating, setCreating] = useState(false);

  const { data: achievements, error: achievementsError } = useQuery({
    queryKey: ["school-achievements", schoolId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("school_achievements")
        .select("id, school_id, olympiad_slug, student_name, medal, year, notes")
        .eq("school_id", schoolId)
        .order("year", { ascending: false });
      if (error) throw error;
      return (data ?? []) as AchievementRow[];
    },
  });

  const { data: participation } = useQuery({
    queryKey: ["school-participation-list", schoolId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("school_olympiad_participation")
        .select("olympiad_slug, participants_count, year")
        .eq("school_id", schoolId);
      if (error) throw error;
      return (data ?? []) as ParticipationRow[];
    },
  });

  const rows = achievements ?? [];
  const grouped = useMemo(() => {
    const map = new Map<string, AchievementRow[]>();
    for (const row of rows) {
      const arr = map.get(row.olympiad_slug) ?? [];
      arr.push(row);
      map.set(row.olympiad_slug, arr);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [rows]);

  const participantsBySlug = useMemo(() => {
    const m: Record<string, number> = {};
    for (const p of participation ?? []) {
      m[p.olympiad_slug] = (m[p.olympiad_slug] ?? 0) + (p.participants_count || 0);
    }
    return m;
  }, [participation]);

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("school_achievements").delete().eq("id", id);
    if (error) { toast.error(`Erro ao excluir: ${error.message}`); return; }
    toast.success("Removido.");
    qc.invalidateQueries({ queryKey: ["school-achievements", schoolId] });
  };

  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold flex items-center gap-2"><Award className="h-4 w-4 text-primary" /> Conquistas</h2>
          <p className="text-xs text-muted-foreground">Medalhas e menções obtidas pela escola.</p>
        </div>
        <Button size="sm" onClick={() => setCreating(true)}><Plus className="mr-1 h-4 w-4" /> Adicionar</Button>
      </div>

      {achievementsError && (
        <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          Não foi possível carregar as conquistas: {(achievementsError as Error).message}
        </div>
      )}

      <AchievementsCharts rows={rows} bySlug={bySlug} />

      {grouped.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          Nenhuma conquista cadastrada ainda.
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map(([slug, items]) => {
            const oly = bySlug[slug];
            const counts: Record<Medal, number> = { ouro: 0, prata: 0, bronze: 0, merito: 0, mencao: 0 };
            for (const a of items) counts[a.medal] = (counts[a.medal] ?? 0) + 1;
            return (
              <div key={slug} className="rounded-2xl border border-border bg-card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
                  <div>
                    <div className="text-sm font-semibold">{oly?.name ?? slug}</div>
                    <div className="text-xs text-muted-foreground">
                      Participantes: <strong>{participantsBySlug[slug] ?? 0}</strong>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(Object.keys(MEDAL_META) as Medal[]).map((m) =>
                      counts[m] > 0 ? (
                        <span key={m} className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-xs">
                          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: MEDAL_META[m].color }} />
                          {MEDAL_META[m].label} <strong className="tabular-nums">{counts[m]}</strong>
                        </span>
                      ) : null,
                    )}
                  </div>
                </div>
                <ul className="divide-y divide-border">
                  {items.map((a) => (
                    <li key={a.id} className="flex items-center justify-between gap-3 p-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: MEDAL_META[a.medal].color }} />
                        <div className="min-w-0">
                          <div className="text-sm font-medium truncate">{a.student_name ?? "—"}</div>
                          <div className="text-xs text-muted-foreground">
                            {MEDAL_META[a.medal].label} • {a.year}{a.notes ? ` • ${a.notes}` : ""}
                          </div>
                        </div>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setEditing(a)} aria-label="Editar">
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => handleDelete(a.id)} aria-label="Excluir">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}

      {(creating || editing) && (
        <AchievementEditor
          row={editing}
          schoolId={schoolId}
          createdBy={user?.id ?? null}
          onClose={() => { setCreating(false); setEditing(null); }}
        />
      )}
    </section>
  );
}

function AchievementEditor({
  row, schoolId, createdBy, onClose,
}: {
  row: AchievementRow | null;
  schoolId: string;
  createdBy: string | null;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const { list } = useOlympiads();
  const [saving, setSaving] = useState(false);
  const [slug, setSlug] = useState(row?.olympiad_slug ?? list[0]?.slug ?? "");
  const [studentName, setStudentName] = useState(row?.student_name ?? "");
  const [medal, setMedal] = useState<Medal>(row?.medal ?? "ouro");
  const [year, setYear] = useState<number>(row?.year ?? new Date().getFullYear());
  const [notes, setNotes] = useState(row?.notes ?? "");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slug) { toast.error("Selecione uma olimpíada."); return; }
    if (!Number.isFinite(year) || year < 2000 || year > 2100) { toast.error("Informe um ano válido."); return; }
    setSaving(true);
    const payload = {
      school_id: schoolId,
      olympiad_slug: slug,
      student_name: studentName.trim() || null,
      medal,
      year,
      notes: notes.trim() || null,
    };
    let authorId = createdBy;
    if (!authorId) {
      const { data } = await supabase.auth.getUser();
      authorId = data.user?.id ?? null;
    }
    if (!row && !authorId) {
      setSaving(false);
      toast.error("Sessão expirada. Entre novamente para salvar.");
      return;
    }
    const { error } = row
      ? await supabase.from("school_achievements").update(payload).eq("id", row.id)
      : await supabase.from("school_achievements").insert({ ...payload, created_by: authorId! });
    setSaving(false);
    if (error) { toast.error(`Erro ao salvar: ${error.message}`); return; }
    toast.success(row ? "Atualizado." : "Conquista adicionada.");
    await qc.invalidateQueries({ queryKey: ["school-achievements", schoolId] });
    onClose();
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{row ? "Editar conquista" : "Nova conquista"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label>Olimpíada</Label>
            <Select value={slug} onValueChange={setSlug}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {list.map((o) => (
                  <SelectItem key={o.slug} value={o.slug}>{o.acronym} — {o.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Aluno (opcional)</Label>
              <Input value={studentName} onChange={(e) => setStudentName(e.target.value)} maxLength={120} />
            </div>
            <div className="space-y-2">
              <Label>Medalha</Label>
              <Select value={medal} onValueChange={(v) => setMedal(v as Medal)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(MEDAL_META) as Medal[]).map((m) => (
                    <SelectItem key={m} value={m}>{MEDAL_META[m].label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Ano</Label>
              <Input type="number" min={2000} max={2100} value={year} onChange={(e) => setYear(Number(e.target.value))} required />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Observações (opcional)</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} maxLength={500} />
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Salvar"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

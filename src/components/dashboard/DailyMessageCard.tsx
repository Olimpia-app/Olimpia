import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Sparkles, Pencil, Trash2, Plus, ExternalLink, Bot } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useVisibleOlympiads } from "@/hooks/useVisibleOlympiads";
import { CATEGORIES, type CategoryId, categoryColorVar, categorySoftVar } from "@/data/categories";
import { addOneDayIso, todayIso } from "@/lib/dates";

interface DailyMessageRow {
  id: string;
  title: string;
  body: string | null;
  image_url: string | null;
  link_url: string | null;
  link_label: string | null;
  olympiad_slug: string | null;
  category: string | null;
  starts_at: string;
  ends_at: string | null;
  is_auto: boolean;
  created_by: string | null;
}

const QUERY_KEY = ["daily-messages-active"];

function inputToIsoOrNull(v: string): string | null {
  if (!v) return null;
  // datetime-local => local time, treat as local
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}
function isoToInput(v: string | null): string {
  if (!v) return "";
  const d = new Date(v);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function DailyMessageCard() {
  const { profile } = useAuth();
  const isAdmin = profile?.role === "admin";
  const qc = useQueryClient();
  const { list } = useVisibleOlympiads();
  const olyBySlug = useMemo(() => Object.fromEntries(list.map((o) => [o.slug, o])), [list]);

  const [editing, setEditing] = useState<DailyMessageRow | null>(null);
  const [creating, setCreating] = useState(false);

  const { data } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: async () => {
      const nowIso = new Date().toISOString();
      const { data, error } = await supabase
        .from("daily_messages")
        .select("*")
        .lte("starts_at", nowIso)
        .or(`ends_at.is.null,ends_at.gte.${nowIso}`)
        .order("starts_at", { ascending: false })
        .limit(10);
      if (error) throw error;
      return (data ?? []) as DailyMessageRow[];
    },
  });

  // Auto-generate messages for exams happening tomorrow (admin client only writes;
  // others just read). The "tomorrow" check uses local date.
  useEffect(() => {
    if (!isAdmin) return;
    if (!data) return;
    const tomorrow = addOneDayIso(todayIso());
    const existingSlugs = new Set(
      data.filter((m) => m.is_auto).map((m) => m.olympiad_slug).filter(Boolean) as string[],
    );
    const toCreate: Array<{ oly: typeof list[number]; date: string }> = [];
    for (const oly of list) {
      const examTomorrow = (oly.events ?? []).some(
        (ev) => ev.type.startsWith("prova") && (ev.start ?? "") === tomorrow,
      );
      if (examTomorrow && !existingSlugs.has(oly.slug)) {
        toCreate.push({ oly, date: tomorrow });
      }
    }
    if (toCreate.length === 0) return;
    void (async () => {
      const endsAt = new Date();
      endsAt.setDate(endsAt.getDate() + 2);
      const rows = toCreate.map(({ oly }) => ({
        title: `Amanhã: ${oly.name}`,
        body: `Prova de ${oly.name} acontece amanhã. Boa sorte aos participantes!`,
        olympiad_slug: oly.slug,
        category: oly.category,
        is_auto: true,
        starts_at: new Date().toISOString(),
        ends_at: endsAt.toISOString(),
      }));
      const { error } = await supabase.from("daily_messages").insert(rows);
      if (!error) qc.invalidateQueries({ queryKey: QUERY_KEY });
    })();
  }, [isAdmin, data, list, qc]);

  const rows = data ?? [];

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("daily_messages").delete().eq("id", id);
    if (error) {
      toast.error("Não foi possível excluir.");
      return;
    }
    toast.success("Mensagem removida.");
    qc.invalidateQueries({ queryKey: QUERY_KEY });
  };

  // Don't render anything when not admin and no rows.
  if (rows.length === 0 && !isAdmin) return null;

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-muted-foreground">
            Mensagem do dia
          </h2>
        </div>
        {isAdmin && (
          <Button size="sm" variant="outline" onClick={() => setCreating(true)}>
            <Plus className="mr-1 h-4 w-4" /> Nova mensagem
          </Button>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/50 p-6 text-sm text-muted-foreground">
          Nenhuma mensagem ativa no momento.
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((row) => {
            const cat = (row.category ?? null) as CategoryId | null;
            const color = cat ? categoryColorVar(cat) : "hsl(var(--primary))";
            const soft = cat ? categorySoftVar(cat) : "hsl(var(--primary) / 0.12)";
            const oly = row.olympiad_slug ? olyBySlug[row.olympiad_slug] : null;
            return (
              <article
                key={row.id}
                className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 transition-shadow hover:shadow-md"
                style={{ borderInlineStartWidth: 4, borderInlineStartColor: color, background: `linear-gradient(180deg, ${soft}, transparent 40%)` }}
              >
                <div className="flex flex-col gap-4 sm:flex-row">
                  {row.image_url && (
                    <img
                      src={row.image_url}
                      alt=""
                      className="h-28 w-full max-w-[140px] flex-none rounded-xl object-cover sm:h-24"
                      loading="lazy"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold leading-tight">{row.title}</h3>
                          {row.is_auto && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                              <Bot className="h-3 w-3" /> Auto
                            </span>
                          )}
                        </div>
                        {oly && (
                          <Link
                            to="/olympiads/$slug"
                            params={{ slug: oly.slug }}
                            className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                          >
                            {oly.acronym} <ExternalLink className="h-3 w-3" />
                          </Link>
                        )}
                      </div>
                      {isAdmin && (
                        <div className="flex shrink-0 gap-1">
                          <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setEditing(row)} aria-label="Editar">
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => handleDelete(row.id)} aria-label="Excluir">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                    </div>
                    {row.body && (
                      <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{row.body}</p>
                    )}
                    {row.link_url && (
                      <a
                        href={row.link_url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                      >
                        {row.link_label || "Saiba mais"} <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {isAdmin && (creating || editing) && (
        <DailyMessageEditor
          row={editing}
          onClose={() => {
            setCreating(false);
            setEditing(null);
          }}
        />
      )}
    </section>
  );
}

function DailyMessageEditor({
  row,
  onClose,
}: {
  row: DailyMessageRow | null;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const { user } = useAuth();
  const { list } = useVisibleOlympiads();
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState(row?.title ?? "");
  const [body, setBody] = useState(row?.body ?? "");
  const [imageUrl, setImageUrl] = useState(row?.image_url ?? "");
  const [linkUrl, setLinkUrl] = useState(row?.link_url ?? "");
  const [linkLabel, setLinkLabel] = useState(row?.link_label ?? "");
  const [olympiadSlug, setOlympiadSlug] = useState<string>(row?.olympiad_slug ?? "__none__");
  const [category, setCategory] = useState<string>(row?.category ?? "__none__");
  const [startsAt, setStartsAt] = useState(isoToInput(row?.starts_at ?? new Date().toISOString()));
  const [endsAt, setEndsAt] = useState(isoToInput(row?.ends_at ?? null));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Informe um título.");
      return;
    }
    setSaving(true);
    const payload = {
      title: title.trim(),
      body: body.trim() || null,
      image_url: imageUrl.trim() || null,
      link_url: linkUrl.trim() || null,
      link_label: linkLabel.trim() || null,
      olympiad_slug: olympiadSlug === "__none__" ? null : olympiadSlug,
      category: category === "__none__" ? null : category,
      starts_at: inputToIsoOrNull(startsAt) ?? new Date().toISOString(),
      ends_at: inputToIsoOrNull(endsAt),
    };
    const { error } = row
      ? await supabase.from("daily_messages").update(payload).eq("id", row.id)
      : await supabase.from("daily_messages").insert({ ...payload, created_by: user?.id, is_auto: false });
    setSaving(false);
    if (error) {
      toast.error("Não foi possível salvar.");
      return;
    }
    toast.success(row ? "Mensagem atualizada." : "Mensagem criada.");
    qc.invalidateQueries({ queryKey: QUERY_KEY });
    onClose();
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{row ? "Editar mensagem do dia" : "Nova mensagem do dia"}</DialogTitle>
          <DialogDescription>Visível para todos os usuários enquanto estiver ativa.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="dm-title">Título</Label>
            <Input id="dm-title" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="dm-body">Mensagem</Label>
            <Textarea id="dm-body" value={body} onChange={(e) => setBody(e.target.value)} rows={4} maxLength={2000} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Olimpíada (opcional)</Label>
              <Select value={olympiadSlug} onValueChange={setOlympiadSlug}>
                <SelectTrigger><SelectValue placeholder="Nenhuma" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Nenhuma</SelectItem>
                  {list.map((o) => (
                    <SelectItem key={o.slug} value={o.slug}>{o.acronym} — {o.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Área (opcional)</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger><SelectValue placeholder="Nenhuma" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Nenhuma</SelectItem>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="dm-image">URL da imagem (opcional)</Label>
            <Input id="dm-image" type="url" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://..." />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="dm-link">Link (opcional)</Label>
              <Input id="dm-link" type="url" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} placeholder="https://..." />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dm-link-label">Texto do botão</Label>
              <Input id="dm-link-label" value={linkLabel} onChange={(e) => setLinkLabel(e.target.value)} placeholder="Saiba mais" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="dm-starts">Início</Label>
              <Input id="dm-starts" type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dm-ends">Fim (opcional)</Label>
              <Input id="dm-ends" type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
            </div>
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

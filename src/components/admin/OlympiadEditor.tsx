import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { CATEGORIES } from "@/data/categories";
import type { CategoryId } from "@/data/categories";
import type { EventType, StatusKey } from "@/data/types";
import { EVENT_TYPE_LABEL } from "@/data/types";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Trash2, Save, Loader2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { OLYMPIADS_QUERY_KEY, type OverrideData, type UserOlympiadData } from "@/data/olympiadsRuntime";
import { OLYMPIAD_BY_SLUG } from "@/data/olympiads";
import { useAuth } from "@/hooks/useAuth";
import { defaultOlympiadScope } from "@/lib/permissions";

interface EventDraft {
  id?: string;
  type: EventType;
  label: string;
  start_date: string;
  end_date: string;
}

interface MaterialDraft {
  id?: string;
  title: string;
  url: string;
  kind: string;
  description: string;
}

interface AnnouncementDraft {
  id?: string;
  message: string;
}

const STATUS_OPTIONS: StatusKey[] = [
  "inscricoes_abertas", "inscricoes_encerradas", "em_andamento", "encerrada",
  "a_definir", "a_definir_confirmada", "a_definir_2026_2", "a_definir_2027", "a_confirmar",
];

const EVENT_TYPES: EventType[] = [
  "inscricoes_inicio", "inscricoes_fim", "prova_1", "prova_2", "prova_3",
  "classificados", "resultados", "premiacao", "outro",
];

const AUDIENCES = ["Fundamental I", "Fundamental II", "Ensino Médio"];

export function OlympiadEditor({ slug, isNew }: { slug?: string; isNew?: boolean }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { profile } = useAuth();
  const isAdmin = profile?.role === "admin";
  const personal = !isAdmin;
  const baseStatic = slug ? OLYMPIAD_BY_SLUG[slug] : undefined;
  const [scope, setScope] = useState<"user" | "school">(() => defaultOlympiadScope(profile));
  const [rowId, setRowId] = useState<string | null>(null);

  const [data, setData] = useState<OverrideData & { slug: string }>(() => ({
    slug: slug ?? "",
    name: baseStatic?.name ?? "",
    acronym: baseStatic?.acronym ?? "",
    category: (baseStatic?.category as CategoryId) ?? "math",
    organizer: baseStatic?.organizer ?? "",
    audience: baseStatic?.audience ?? [],
    subjects: baseStatic?.subjects ?? [],
    website: baseStatic?.website ?? "",
    regulation: baseStatic?.regulation ?? "",
    instagram: baseStatic?.instagram ?? "",
    youtube: baseStatic?.youtube ?? "",
    description: baseStatic?.description ?? "",
    has_fee: baseStatic?.hasFee ?? false,
    default_status: baseStatic?.defaultStatus,
    logo_url: "",
  }));
  const [events, setEvents] = useState<EventDraft[]>([]);
  const [materials, setMaterials] = useState<MaterialDraft[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementDraft[]>([]);
  const [saving, setSaving] = useState(false);
  const [loadingExtras, setLoadingExtras] = useState(true);

  // Load existing override + events + materials + announcements
  useEffect(() => {
    if (!slug) {
      setLoadingExtras(false);
      return;
    }
    if (personal) {
      supabase
        .from("user_olympiads")
        .select("id, scope, data")
        .eq("slug", slug)
        .maybeSingle()
        .then(({ data: row }) => {
          if (row) {
            setRowId(row.id);
            setScope((row.scope as "user" | "school") ?? "user");
            const d = (row.data ?? {}) as UserOlympiadData;
            setData((cur) => ({ ...cur, ...d }));
            setEvents(
              (d.events ?? []).map((e) => ({
                type: e.type,
                label: e.label ?? "",
                start_date: e.start,
                end_date: e.end ?? "",
              })),
            );
          } else if (baseStatic) {
            setEvents(
              baseStatic.events.map((e) => ({
                type: e.type,
                label: e.label ?? "",
                start_date: e.start,
                end_date: e.end ?? "",
              })),
            );
          }
          setLoadingExtras(false);
        });
      return;
    }
    Promise.all([
      supabase.from("olympiad_overrides").select("data").eq("slug", slug).maybeSingle(),
      supabase.from("olympiad_events_db").select("id, type, label, start_date, end_date").eq("slug", slug),
      supabase.from("materials").select("id, title, url, kind, description").eq("olympiad_slug", slug),
      supabase.from("announcements").select("id, message").eq("olympiad_slug", slug),
    ]).then(([ov, ev, mt, an]) => {
      if (ov.data?.data) {
        const d = ov.data.data as OverrideData;
        setData((cur) => ({ ...cur, ...d }));
      }
      if (ev.data && ev.data.length > 0) {
        setEvents(ev.data.map((r) => ({
          id: r.id,
          type: r.type as EventType,
          label: r.label ?? "",
          start_date: r.start_date,
          end_date: r.end_date ?? "",
        })));
      } else if (baseStatic) {
        setEvents(baseStatic.events.map((e) => ({
          type: e.type,
          label: e.label ?? "",
          start_date: e.start,
          end_date: e.end ?? "",
        })));
      }
      setMaterials((mt.data ?? []).map((m) => ({
        id: m.id, title: m.title, url: m.url ?? "", kind: m.kind, description: m.description ?? "",
      })));
      setAnnouncements((an.data ?? []).map((a) => ({ id: a.id, message: a.message })));
      setLoadingExtras(false);
    });
  }, [slug, baseStatic, personal]);

  const slugify = (s: string) =>
    s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

  const save = async () => {
    setSaving(true);
    try {
      const finalSlug = isNew ? (data.slug || slugify(data.acronym || data.name || "")) : slug!;
      if (!finalSlug) {
        toast.error("Defina um identificador (slug).");
        return;
      }

      const payload: OverrideData = {
        name: data.name,
        acronym: data.acronym,
        category: data.category,
        organizer: data.organizer || undefined,
        audience: data.audience,
        subjects: data.subjects,
        website: data.website || undefined,
        regulation: data.regulation || undefined,
        instagram: data.instagram || undefined,
        youtube: data.youtube || undefined,
        description: data.description || undefined,
        has_fee: data.has_fee,
        default_status: data.default_status,
        logo_url: data.logo_url || undefined,
        is_new: isNew || undefined,
      };

      if (personal) {
        if (!profile?.id) {
          toast.error("Faça login para salvar.");
          return;
        }
        const userPayload: UserOlympiadData = {
          ...payload,
          events: events
            .filter((e) => e.start_date)
            .map((e) => ({
              type: e.type,
              label: e.label || undefined,
              start: e.start_date,
              end: e.end_date || undefined,
            })),
        };
        const row = {
          ...(rowId ? { id: rowId } : {}),
          slug: finalSlug,
          owner_id: profile.id,
          scope,
          school_id: scope === "school" ? profile.school_id : null,
          data: userPayload as never,
        };
        const { error } = await supabase
          .from("user_olympiads")
          .upsert(row as never, { onConflict: "owner_id,slug" } as never);
        if (error) throw error;
        await qc.invalidateQueries({ queryKey: OLYMPIADS_QUERY_KEY });
        toast.success("Alterações salvas.");
        navigate({ to: "/olympiads/$slug", params: { slug: finalSlug } });
        return;
      }

      const { error: ovErr } = await supabase
        .from("olympiad_overrides")
        .upsert({ slug: finalSlug, data: payload as never, deleted: false }, { onConflict: "slug" } as never);
      if (ovErr) throw ovErr;

      // Replace events: delete all, insert new
      await supabase.from("olympiad_events_db").delete().eq("slug", finalSlug);
      if (events.length > 0) {
        const rows = events
          .filter((e) => e.start_date)
          .map((e, i) => ({
            slug: finalSlug, type: e.type, label: e.label || null,
            start_date: e.start_date, end_date: e.end_date || null, sort: i,
          }));
        if (rows.length > 0) {
          const { error } = await supabase.from("olympiad_events_db").insert(rows);
          if (error) throw error;
        }
      }

      // Replace materials
      await supabase.from("materials").delete().eq("olympiad_slug", finalSlug);
      if (materials.length > 0) {
        const rows = materials.filter((m) => m.title).map((m) => ({
          olympiad_slug: finalSlug, title: m.title, url: m.url || null, kind: m.kind || "link",
          description: m.description || null,
        }));
        if (rows.length > 0) {
          const { error } = await supabase.from("materials").insert(rows);
          if (error) throw error;
        }
      }

      // Replace announcements
      await supabase.from("announcements").delete().eq("olympiad_slug", finalSlug);
      if (announcements.length > 0) {
        const rows = announcements.filter((a) => a.message).map((a) => ({
          olympiad_slug: finalSlug, message: a.message,
        }));
        if (rows.length > 0) {
          const { error } = await supabase.from("announcements").insert(rows);
          if (error) throw error;
        }
      }

      await qc.invalidateQueries({ queryKey: OLYMPIADS_QUERY_KEY });
      toast.success("Alterações salvas.");
      navigate({ to: "/olympiads/$slug", params: { slug: finalSlug } });
    } catch (e) {
      console.error(e);
      toast.error("Erro ao salvar.");
    } finally {
      setSaving(false);
    }
  };

  const uploadLogo = async (file: File) => {
    const ext = file.name.split(".").pop();
    const path = `${slug ?? "new"}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("olympiad-banners").upload(path, file, { upsert: true });
    if (error) {
      toast.error("Erro ao enviar logo.");
      return;
    }
    const { data: pub } = supabase.storage.from("olympiad-banners").getPublicUrl(path);
    setData((cur) => ({ ...cur, logo_url: pub.publicUrl }));
    toast.success("Logo enviada.");
  };

  if (loadingExtras) {
    return <div className="mx-auto max-w-4xl px-4 py-12 text-center text-muted-foreground">Carregando…</div>;
  }

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 pb-44 space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">
          {isNew ? "Nova olimpíada" : `Editar — ${data.acronym}`}
        </h1>
        <p className="text-muted-foreground text-sm">
          {personal
            ? scope === "school"
              ? "Esta olimpíada fica visível para os usuários vinculados à sua escola."
              : "Esta olimpíada fica visível apenas para você."
            : "Edições ficam visíveis para todos os usuários (logados ou não)."}
        </p>
      </header>

      {personal && (profile?.role === "escola" || profile?.role === "professor") && (
        <div className="rounded-2xl border border-border bg-card p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold">Compartilhar com a escola</div>
            <div className="text-xs text-muted-foreground">
              Visível para todos os alunos e professores vinculados.
            </div>
          </div>
          <Switch
            checked={scope === "school"}
            disabled={!profile?.school_id}
            onCheckedChange={(v) => setScope(v ? "school" : "user")}
          />
        </div>
      )}

      <Tabs defaultValue="info" className="space-y-6">
        <TabsList className={personal ? "grid grid-cols-2 w-full" : "grid grid-cols-4 w-full"}>
          <TabsTrigger value="info">Informações</TabsTrigger>
          <TabsTrigger value="cronograma">Cronograma</TabsTrigger>
          {!personal && <TabsTrigger value="materiais">Materiais</TabsTrigger>}
          {!personal && <TabsTrigger value="avisos">Avisos</TabsTrigger>}
        </TabsList>

        <TabsContent value="info" className="space-y-4">
          <div className="rounded-2xl border border-border bg-card p-6 space-y-4">
            {isNew && (
              <Field label="Identificador (slug)">
                <Input value={data.slug} onChange={(e) => setData({ ...data, slug: e.target.value })}
                  placeholder="ex: obmep" />
              </Field>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-4">
              <Field label="Acrônimo">
                <Input value={data.acronym ?? ""} onChange={(e) => setData({ ...data, acronym: e.target.value })} />
              </Field>
              <Field label="Nome completo">
                <Input value={data.name ?? ""} onChange={(e) => setData({ ...data, name: e.target.value })} />
              </Field>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Categoria">
                <Select value={data.category} onValueChange={(v) => setData({ ...data, category: v as CategoryId })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Organizadora">
                <Input value={data.organizer ?? ""} onChange={(e) => setData({ ...data, organizer: e.target.value })} />
              </Field>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Website">
                <Input value={data.website ?? ""} onChange={(e) => setData({ ...data, website: e.target.value })} placeholder="https://…" />
              </Field>
              <Field label="Regulamento (link)">
                <Input value={data.regulation ?? ""} onChange={(e) => setData({ ...data, regulation: e.target.value })} placeholder="https://…" />
              </Field>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Instagram (URL)">
                <Input value={data.instagram ?? ""} onChange={(e) => setData({ ...data, instagram: e.target.value })} placeholder="https://instagram.com/…" />
              </Field>
              <Field label="YouTube (URL)">
                <Input value={data.youtube ?? ""} onChange={(e) => setData({ ...data, youtube: e.target.value })} placeholder="https://youtube.com/…" />
              </Field>
            </div>
            <Field label="Descrição">
              <Textarea rows={4} value={data.description ?? ""}
                onChange={(e) => setData({ ...data, description: e.target.value })} />
            </Field>
            <Field label="Público-alvo">
              <div className="flex flex-wrap gap-3">
                {AUDIENCES.map((a) => {
                  const checked = (data.audience ?? []).includes(a);
                  return (
                    <label key={a} className="flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={checked} onChange={(e) => {
                        const cur = new Set(data.audience ?? []);
                        if (e.target.checked) cur.add(a); else cur.delete(a);
                        setData({ ...data, audience: Array.from(cur) });
                      }} />
                      {a}
                    </label>
                  );
                })}
              </div>
            </Field>
            <Field label="Áreas (separadas por vírgula)">
              <Input value={(data.subjects ?? []).join(", ")}
                onChange={(e) => setData({ ...data, subjects: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Status padrão (opcional)">
                <Select value={data.default_status ?? "__none"}
                  onValueChange={(v) => setData({ ...data, default_status: v === "__none" ? undefined : v as StatusKey })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none">Nenhum (calcular por data)</SelectItem>
                    {STATUS_OPTIONS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Cobra inscrição?">
                <div className="flex items-center gap-2 h-10">
                  <Switch checked={!!data.has_fee} onCheckedChange={(v) => setData({ ...data, has_fee: !!v })} />
                  <span className="text-sm text-muted-foreground">{data.has_fee ? "Sim" : "Não"}</span>
                </div>
              </Field>
            </div>
            <Field label="Logo">
              <div className="flex items-center gap-3">
                {data.logo_url && (
                  <img src={data.logo_url} alt="logo" className="h-12 w-12 rounded object-cover border" />
                )}
                <Input type="file" accept="image/*"
                  onChange={(e) => e.target.files?.[0] && uploadLogo(e.target.files[0])} />
              </div>
            </Field>
          </div>
        </TabsContent>

        <TabsContent value="cronograma" className="space-y-4">
          <div className="rounded-xl border border-amber-200/50 bg-amber-50/50 dark:bg-amber-950/20 dark:border-amber-900/50 p-4 text-sm text-amber-900 dark:text-amber-200 mb-4">
            Dica: Preencha datas completas (dia, mês, ano) para que apareçam no cronograma. Sem o dia, o evento é tratado como "apenas mês" e não aparecerá no calendário público.
          </div>
          <div className="rounded-2xl border border-border bg-card p-6 space-y-3">
            {events.map((ev, i) => (
              <div key={i} className="grid grid-cols-[1fr_1fr_140px_140px_auto] gap-2 items-end">
                <Field label={i === 0 ? "Tipo" : ""}>
                  <Select value={ev.type} onValueChange={(v) => {
                    const copy = [...events]; copy[i] = { ...ev, type: v as EventType }; setEvents(copy);
                  }}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {EVENT_TYPES.map((t) => <SelectItem key={t} value={t}>{EVENT_TYPE_LABEL[t]}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label={i === 0 ? "Rótulo (opcional)" : ""}>
                  <Input value={ev.label} onChange={(e) => {
                    const copy = [...events]; copy[i] = { ...ev, label: e.target.value }; setEvents(copy);
                  }} />
                </Field>
                <Field label={i === 0 ? "Início (obrigatório)" : ""}>
                  <Input type="date" value={ev.start_date} onChange={(e) => {
                    const copy = [...events]; copy[i] = { ...ev, start_date: e.target.value }; setEvents(copy);
                  }} />
                </Field>
                <Field label={i === 0 ? "Fim (opcional)" : ""}>
                  <Input type="date" value={ev.end_date} onChange={(e) => {
                    const copy = [...events]; copy[i] = { ...ev, end_date: e.target.value }; setEvents(copy);
                  }} />
                </Field>
                <Button variant="ghost" size="icon" onClick={() => setEvents(events.filter((_, j) => j !== i))}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <Button variant="outline" onClick={() => setEvents([...events, { type: "outro", label: "", start_date: "", end_date: "" }])}>
              <Plus className="h-4 w-4 mr-2" /> Adicionar evento
            </Button>
          </div>
        </TabsContent>

        {!personal && (
        <TabsContent value="materiais" className="space-y-4">
          <div className="rounded-2xl border border-border bg-card p-6 space-y-3">
            {materials.map((m, i) => (
              <div key={i} className="space-y-2 border-b border-border pb-3 last:border-b-0">
                <div className="grid grid-cols-[1fr_160px_auto] gap-2">
                  <Input placeholder="Título" value={m.title} onChange={(e) => {
                    const c = [...materials]; c[i] = { ...m, title: e.target.value }; setMaterials(c);
                  }} />
                  <Select value={m.kind || "link"} onValueChange={(v) => {
                    const c = [...materials]; c[i] = { ...m, kind: v }; setMaterials(c);
                  }}>
                    <SelectTrigger><SelectValue placeholder="Tipo" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="link">Link</SelectItem>
                      <SelectItem value="prova">Prova anterior</SelectItem>
                      <SelectItem value="gabarito">Gabarito</SelectItem>
                      <SelectItem value="edital">Edital</SelectItem>
                      <SelectItem value="apostila">Apostila</SelectItem>
                      <SelectItem value="video">Vídeo</SelectItem>
                      <SelectItem value="outro">Outro</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button variant="ghost" size="icon" onClick={() => setMaterials(materials.filter((_, j) => j !== i))}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <Input placeholder="URL (https://…)" value={m.url} onChange={(e) => {
                  const c = [...materials]; c[i] = { ...m, url: e.target.value }; setMaterials(c);
                }} />
                <Textarea rows={2} placeholder="Descrição (opcional)" value={m.description} onChange={(e) => {
                  const c = [...materials]; c[i] = { ...m, description: e.target.value }; setMaterials(c);
                }} />
              </div>
            ))}
            <Button variant="outline" onClick={() => setMaterials([...materials, { title: "", url: "", kind: "link", description: "" }])}>
              <Plus className="h-4 w-4 mr-2" /> Adicionar material
            </Button>
          </div>
        </TabsContent>
        )}

        {!personal && (
        <TabsContent value="avisos" className="space-y-4">
          <div className="rounded-2xl border border-border bg-card p-6 space-y-3">
            {announcements.map((a, i) => (
              <div key={i} className="flex gap-2 items-start">
                <Textarea rows={2} value={a.message} onChange={(e) => {
                  const c = [...announcements]; c[i] = { ...a, message: e.target.value }; setAnnouncements(c);
                }} />
                <Button variant="ghost" size="icon" onClick={() => setAnnouncements(announcements.filter((_, j) => j !== i))}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <Button variant="outline" onClick={() => setAnnouncements([...announcements, { message: "" }])}>
              <Plus className="h-4 w-4 mr-2" /> Adicionar aviso
            </Button>
          </div>
        </TabsContent>
        )}
      </Tabs>

      <div
        className="fixed inset-x-0 bottom-0 border-t border-border bg-background/95 backdrop-blur z-50 md:bottom-0"
        style={{ paddingBottom: "max(env(safe-area-inset-bottom), 0px)" }}
      >
        <div className="mx-auto max-w-4xl px-4 sm:px-6 py-3 flex justify-end gap-2">
          <Button variant="outline" onClick={() => navigate({ to: "/olympiads" })}>Cancelar</Button>
          <Button onClick={save} disabled={saving}>
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Salvar alterações
          </Button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      {label && <Label className="text-xs text-muted-foreground">{label}</Label>}
      {children}
    </div>
  );
}

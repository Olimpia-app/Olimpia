import { useEffect, useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, ExternalLink, FileText, Instagram, Plus, ScrollText, Trash2, Youtube, FileQuestion, FileCheck2, BookOpen, Video, Link as LinkIcon } from "lucide-react";
import { OLYMPIAD_BY_SLUG } from "@/data/olympiads";
import { useOlympiads } from "@/data/olympiadsRuntime";
import { CATEGORY_BY_ID, categoryColorVar } from "@/data/categories";
import { CategoryBadge } from "@/components/olympiads/CategoryBadge";
import { StatusBadge } from "@/components/olympiads/StatusBadge";
import { OlympiadTimeline } from "@/components/olympiads/OlympiadTimeline";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { deriveStatus } from "@/data/events";
import { useSchoolState } from "@/hooks/useSchoolState";
import { useSchoolSettingsSync } from "@/hooks/useSchoolSettingsSync";
import { AdminFabs } from "@/components/admin/AdminFabs";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";

export const Route = createFileRoute("/olympiads/$slug")({
  loader: ({ params }) => {
    return { olympiad: OLYMPIAD_BY_SLUG[params.slug] ?? null, slug: params.slug };
  },
  notFoundComponent: () => (
    <div className="mx-auto max-w-3xl px-4 py-20 text-center space-y-4">
      <h1 className="text-2xl font-bold">Olimpíada não encontrada</h1>
      <Button asChild variant="outline">
        <Link to="/olympiads"><ArrowLeft className="mr-2 h-4 w-4" /> Voltar para a lista</Link>
      </Button>
    </div>
  ),
  component: OlympiadDetail,
});

interface MaterialRow {
  id: string;
  title: string;
  url: string | null;
  kind: string;
  description: string | null;
}

function OlympiadDetail() {
  const params = Route.useParams();
  const { bySlug, loading } = useOlympiads();
  const o = bySlug[params.slug] ?? OLYMPIAD_BY_SLUG[params.slug];
  const { getStatusOverride, getNotes, addNote, removeNote } = useSchoolState();
  const { isEnrolled } = useSchoolSettingsSync();
  const [noteDraft, setNoteDraft] = useState("");

  useEffect(() => {
    if (o) document.title = `${o.acronym} — ${o.name} — Olímpia`;
  }, [o]);

  const materialsQuery = useQuery({
    queryKey: ["materials", params.slug],
    queryFn: async () => {
      const { data } = await supabase
        .from("materials")
        .select("id, title, url, kind, description")
        .eq("olympiad_slug", params.slug)
        .order("title");
      return (data ?? []) as MaterialRow[];
    },
    staleTime: 30_000,
  });

  if (!o) {
    if (loading) {
      return <div className="mx-auto max-w-5xl px-4 py-20 text-center text-muted-foreground">Carregando…</div>;
    }
    throw notFound();
  }

  const cat = CATEGORY_BY_ID[o.category];
  const enrolled = isEnrolled(o.slug);
  const status = deriveStatus(o, { isEnrolled: enrolled, override: getStatusOverride(o.slug) });
  const notes = getNotes(o.slug);
  const materials = materialsQuery.data ?? [];

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 space-y-8">
      <div>
        <Link
          to="/olympiads"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Olimpíadas
        </Link>
      </div>

      <header
        className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 sm:p-10 shadow-[var(--shadow-elegant)]"
        style={{
          backgroundImage: `radial-gradient(120% 80% at 0% 0%, color-mix(in oklab, ${categoryColorVar(o.category)} 18%, transparent), transparent 55%), linear-gradient(180deg, transparent, color-mix(in oklab, ${categoryColorVar(o.category)} 5%, transparent))`,
        }}
      >
        <span
          aria-hidden
          className="absolute left-0 top-0 h-full w-1.5"
          style={{ backgroundColor: categoryColorVar(o.category) }}
        />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="mb-3 flex flex-wrap gap-2">
              <CategoryBadge category={o.category} />
              <StatusBadge status={status} />
            </div>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">{o.acronym}</h1>
            <p className="mt-2 text-lg text-muted-foreground">{o.name}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {o.website && (
              <Button asChild variant="outline">
                <a href={o.website} target="_blank" rel="noreferrer">
                  Site oficial <ExternalLink className="ml-2 h-4 w-4" />
                </a>
              </Button>
            )}
            {o.regulation && (
              <Button asChild variant="outline">
                <a href={o.regulation} target="_blank" rel="noreferrer">
                  <ScrollText className="mr-2 h-4 w-4" /> Regulamento
                </a>
              </Button>
            )}
          </div>
        </div>
        <div className="absolute bottom-4 right-4 sm:bottom-6 sm:right-6 flex items-center gap-1">
          {o.instagram && (
            <a
              href={o.instagram}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center rounded-full h-9 w-9 text-muted-foreground transition-colors hover:text-foreground"
              aria-label="Instagram"
            >
              <Instagram className="h-5 w-5" />
            </a>
          )}
          {o.youtube && (
            <a
              href={o.youtube}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center rounded-full h-9 w-9 text-muted-foreground transition-colors hover:text-foreground"
              aria-label="YouTube"
            >
              <Youtube className="h-5 w-5" />
            </a>
          )}
        </div>
      </header>

      <Tabs defaultValue="sobre" className="space-y-6">
        <TabsList>
          <TabsTrigger value="sobre">Sobre</TabsTrigger>
          <TabsTrigger value="cronograma">Cronograma</TabsTrigger>
          <TabsTrigger value="materiais">Materiais</TabsTrigger>
          <TabsTrigger value="avisos">Avisos {notes.length > 0 && `(${notes.length})`}</TabsTrigger>
        </TabsList>

        <TabsContent value="sobre" className="space-y-6">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-elegant)]">
            {o.description ? (
              <p className="text-foreground/90 leading-relaxed">{o.description}</p>
            ) : (
              <p className="text-muted-foreground italic">
                Descrição em breve. Consulte o site oficial para mais detalhes.
              </p>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InfoCard label="Categoria" value={cat.label} />
            <InfoCard label="Organizadora" value={o.organizer ?? "—"} />
            <InfoCard label="Público-alvo" value={(o.audience ?? []).join(", ") || "—"} />
            <InfoCard label="Áreas de conhecimento" value={(o.subjects ?? []).join(", ") || "—"} />
          </div>
        </TabsContent>

        <TabsContent value="cronograma">
          <OlympiadTimeline events={o.events} categoryId={o.category} />
        </TabsContent>

        <TabsContent value="materiais">
          <MaterialsList
            materials={materials}
            loading={materialsQuery.isLoading}
            regulation={o.regulation}
            website={o.website}
          />
        </TabsContent>

        <TabsContent value="avisos" className="space-y-4">
          <div className="rounded-2xl border border-border bg-card p-5 space-y-3 shadow-[var(--shadow-elegant)]">
            <Textarea
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Escreva um aviso ou nota interna para a equipe da escola…"
              rows={3}
            />
            <div className="flex justify-end">
              <Button
                onClick={() => {
                  if (noteDraft.trim()) {
                    addNote(o.slug, noteDraft.trim());
                    setNoteDraft("");
                  }
                }}
                disabled={!noteDraft.trim()}
              >
                <Plus className="mr-2 h-4 w-4" /> Adicionar aviso
              </Button>
            </div>
          </div>

          {notes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              Nenhum aviso interno ainda.
            </div>
          ) : (
            <div className="space-y-3">
              {notes.map((n) => (
                <div key={n.id} className="rounded-xl border border-border bg-card p-4 flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-xs text-muted-foreground">
                      {new Date(n.createdAt).toLocaleString("pt-BR")}
                    </div>
                    <div className="text-sm whitespace-pre-wrap">{n.text}</div>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => removeNote(o.slug, n.id)} aria-label="Remover">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
      <AdminFabs mode="detail" slug={o.slug} />
    </div>
  );
}

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-1 text-sm font-medium">{value}</div>
    </div>
  );
}

function materialIcon(kind: string) {
  const cls = "h-5 w-5";
  switch (kind) {
    case "prova":
      return <FileQuestion className={cls} />;
    case "gabarito":
      return <FileCheck2 className={cls} />;
    case "edital":
      return <ScrollText className={cls} />;
    case "apostila":
      return <BookOpen className={cls} />;
    case "video":
      return <Video className={cls} />;
    case "link":
      return <LinkIcon className={cls} />;
    default:
      return <FileText className={cls} />;
  }
}

function MaterialsList({
  materials,
  loading,
  regulation,
  website,
}: {
  materials: MaterialRow[];
  loading: boolean;
  regulation?: string;
  website?: string;
}) {
  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
        Carregando materiais…
      </div>
    );
  }
  if (materials.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-8 text-center space-y-3 shadow-[var(--shadow-elegant)]">
        <FileText className="h-8 w-8 mx-auto text-muted-foreground" />
        <h3 className="font-semibold">Materiais e provas anteriores</h3>
        <p className="text-sm text-muted-foreground max-w-md mx-auto">
          {website
            ? "Nenhum material cadastrado ainda. Acesse o site oficial ou o regulamento para mais informações."
            : "Materiais e provas anteriores serão adicionados em breve."}
        </p>
        <div className="flex flex-wrap justify-center gap-2 pt-1">
          {website && (
            <Button asChild variant="outline">
              <a href={website} target="_blank" rel="noreferrer">
                Site oficial <ExternalLink className="ml-2 h-4 w-4" />
              </a>
            </Button>
          )}
          {regulation && (
            <Button asChild variant="outline">
              <a href={regulation} target="_blank" rel="noreferrer">
                <ScrollText className="mr-2 h-4 w-4" /> Regulamento
              </a>
            </Button>
          )}
        </div>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {materials.map((m) => (
        <a
          key={m.id}
          href={m.url ?? "#"}
          target={m.url ? "_blank" : undefined}
          rel="noreferrer"
          className="group rounded-2xl border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[var(--shadow-elegant)]"
        >
          <div className="flex items-start gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary shrink-0">
              {materialIcon(m.kind)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <div className="font-semibold truncate">{m.title}</div>
                {m.url && <ExternalLink className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />}
              </div>
              {m.kind && <div className="mt-0.5 text-[11px] uppercase tracking-wider text-muted-foreground">{m.kind}</div>}
              {m.description && <div className="mt-1.5 text-sm text-muted-foreground line-clamp-2">{m.description}</div>}
            </div>
          </div>
        </a>
      ))}
    </div>
  );
}


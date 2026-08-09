import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Megaphone, Trash2, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { useVisibleOlympiads } from "@/hooks/useVisibleOlympiads";

interface SchoolAnnouncementRow {
  id: string;
  school_id: string;
  olympiad_slug: string | null;
  title: string;
  body: string;
  created_by: string;
  created_at: string;
}

export function AnnouncementsCard() {
  const { user, profile } = useAuth();
  const qc = useQueryClient();
  const { list } = useVisibleOlympiads();
  const olympiadBySlug = useMemo(() => Object.fromEntries(list.map((o) => [o.slug, o])), [list]);

  const schoolId = profile?.school_id ?? null;

  const { data } = useQuery({
    queryKey: ["school-announcements", schoolId],
    enabled: !!schoolId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("school_announcements")
        .select("id, school_id, olympiad_slug, title, body, created_by, created_at")
        .eq("school_id", schoolId!)
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return (data ?? []) as SchoolAnnouncementRow[];
    },
  });

  if (!schoolId) return null;
  const rows = data ?? [];
  if (rows.length === 0) return null;

  const canManage = (row: SchoolAnnouncementRow) =>
    profile?.role === "admin" || profile?.role === "escola" || row.created_by === user?.id;

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("school_announcements").delete().eq("id", id);
    if (error) {
      toast.error("Não foi possível excluir o aviso.");
      return;
    }
    toast.success("Aviso removido.");
    qc.invalidateQueries({ queryKey: ["school-announcements", schoolId] });
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2">
        <Megaphone className="h-4 w-4 text-primary" />
        <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-muted-foreground">
          Avisos da sua escola
        </h2>
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {rows.map((row) => {
          const oly = row.olympiad_slug ? olympiadBySlug[row.olympiad_slug] : null;
          return (
            <article
              key={row.id}
              className="relative rounded-2xl border border-border bg-card p-5 transition-shadow hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold leading-tight">{row.title}</h3>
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
                {canManage(row) && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    aria-label="Excluir aviso"
                    onClick={() => handleDelete(row.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{row.body}</p>
              <time className="mt-3 block text-[11px] uppercase tracking-wider text-muted-foreground">
                {new Date(row.created_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "long" })}
              </time>
            </article>
          );
        })}
      </div>
    </section>
  );
}

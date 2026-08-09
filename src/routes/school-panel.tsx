import { createFileRoute, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { GraduationCap, BookOpen, School, BarChart3, Award, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ALL_LEVELS, type AudienceLevel } from "@/hooks/useVisibleOlympiads";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ParticipationChart } from "@/components/school/ParticipationChart";
import { StudentsManager } from "@/components/school/StudentsManager";
import { AchievementsManager } from "@/components/school/AchievementsManager";

interface Member {
  id: string; display_name: string | null; username: string | null;
  cidade: string | null; user_type: string | null;
}

export const Route = createFileRoute("/school-panel")({
  component: Page,
});

function Page() {
  useEffect(() => {
    document.title = "Painel da escola — Olímpia";
  }, []);
  
  const { profile, loading } = useAuth();
  const [schoolId, setSchoolId] = useState<string | null>(null);
  const [school, setSchool] = useState<{ name: string; city: string; state: string } | null>(null);
  const [levels, setLevels] = useState<AudienceLevel[]>(ALL_LEVELS);
  const [savingLevels, setSavingLevels] = useState(false);
  const [members, setMembers] = useState<Member[]>([]);

  useEffect(() => {
    if (!profile || profile.role !== "escola") return;
    supabase.from("schools").select("id, name, city, state, audience_levels").eq("created_by", profile.id).maybeSingle()
      .then(({ data }) => {
        if (!data) return;
        setSchoolId(data.id);
        setSchool({ name: data.name, city: data.city ?? "", state: data.state ?? "" });
        setLevels(((data.audience_levels as AudienceLevel[] | null) ?? ALL_LEVELS));
        supabase.from("profiles")
          .select("id, display_name, username, cidade, user_type")
          .eq("school_id", data.id)
          .then(({ data: m }) => setMembers((m ?? []) as Member[]));
      });
  }, [profile]);

  if (loading) return <div className="mx-auto max-w-4xl px-4 py-12 text-center text-muted-foreground">Carregando…</div>;
  if (!profile) throw redirect({ to: "/" });
  if (profile.role !== "escola") throw redirect({ to: "/" });

  const professors = members.filter((m) => m.user_type === "professor");

  const toggleLevel = (lv: AudienceLevel) => {
    setLevels((cur) => cur.includes(lv) ? cur.filter((x) => x !== lv) : [...cur, lv]);
  };
  const saveLevels = async () => {
    if (!schoolId) return;
    if (levels.length === 0) { toast.error("Selecione pelo menos um nível."); return; }
    setSavingLevels(true);
    const { error } = await supabase.from("schools")
      .update({ audience_levels: levels })
      .eq("id", schoolId);
    setSavingLevels(false);
    if (error) { toast.error("Erro ao salvar."); return; }
    // clear local cache so other hooks refetch
    try { window.localStorage.removeItem("olimpia:school-audience-levels:v1"); } catch { /* ignore */ }
    toast.success("Anos atendidos atualizados.");
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 space-y-8">
      <header className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">{school?.name ?? "Painel da escola"}</h1>
        {school && <p className="text-sm text-muted-foreground">{school.city} — {school.state}</p>}
      </header>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="flex w-full overflow-x-auto sm:w-auto">
          <TabsTrigger value="overview"><BarChart3 className="mr-1 h-4 w-4" /> Visão geral</TabsTrigger>
          <TabsTrigger value="students"><Users className="mr-1 h-4 w-4" /> Alunos</TabsTrigger>
          <TabsTrigger value="achievements"><Award className="mr-1 h-4 w-4" /> Conquistas</TabsTrigger>
          <TabsTrigger value="teachers"><GraduationCap className="mr-1 h-4 w-4" /> Professores</TabsTrigger>
          <TabsTrigger value="config"><School className="mr-1 h-4 w-4" /> Configurações</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <ParticipationChart schoolId={schoolId} />
        </TabsContent>

        <TabsContent value="students">
          {schoolId && <StudentsManager schoolId={schoolId} />}
        </TabsContent>

        <TabsContent value="achievements">
          {schoolId && <AchievementsManager schoolId={schoolId} />}
        </TabsContent>

        <TabsContent value="teachers">
          <Section title="Professores" icon={GraduationCap} items={professors} emptyText="Nenhum professor vinculado." />
        </TabsContent>

        <TabsContent value="config" className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-muted-foreground flex items-center gap-2">
            <School className="h-4 w-4" /> Anos atendidos
          </h2>
          <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
            <p className="text-sm text-muted-foreground">
              Selecione os níveis que a escola oferece. As olimpíadas exibidas para a escola e usuários vinculados
              serão filtradas com base nessa configuração.
            </p>
            <div className="flex flex-wrap gap-4">
              {ALL_LEVELS.map((lv) => (
                <label key={lv} className="flex items-center gap-2 cursor-pointer">
                  <Checkbox checked={levels.includes(lv)} onCheckedChange={() => toggleLevel(lv)} id={`lv-${lv}`} />
                  <Label htmlFor={`lv-${lv}`} className="cursor-pointer">{lv}</Label>
                </label>
              ))}
            </div>
            <div className="flex justify-end">
              <Button onClick={saveLevels} disabled={savingLevels}>Salvar</Button>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

void BookOpen;

function Section({ title, icon: Icon, items, emptyText }: {
  title: string; icon: React.ComponentType<{ className?: string }>; items: Member[]; emptyText: string;
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-muted-foreground flex items-center gap-2">
        <Icon className="h-4 w-4" /> {title} ({items.length})
      </h2>
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        {items.length === 0 ? (
          <div className="p-6 text-sm text-muted-foreground text-center">{emptyText}</div>
        ) : (
          items.map((m, i) => (
            <div key={m.id} className={`grid grid-cols-[1fr_auto_auto] gap-4 p-4 items-center ${i > 0 ? "border-t border-border" : ""}`}>
              <div>
                <div className="font-semibold">{m.display_name ?? "—"}</div>
                <div className="text-xs text-muted-foreground">@{m.username ?? "—"}</div>
              </div>
              <div className="text-sm text-muted-foreground">{m.cidade ?? ""}</div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

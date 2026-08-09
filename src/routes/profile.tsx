import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

export const Route = createFileRoute("/profile")({
  component: ProfilePage,
});

const BR_STATES = ["AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"];

function ProfilePage() {
  useEffect(() => {
    document.title = "Meu perfil — Olímpia";
  }, []);
  
  const { user, profile, loading, refreshProfile } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [cidade, setCidade] = useState("");
  const [estado, setEstado] = useState("");
  const [schoolId, setSchoolId] = useState<string>("");
  const [schools, setSchools] = useState<{ id: string; name: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (profile) {
      setName(profile.display_name ?? "");
      setEmail(profile.email_real ?? "");
      setCidade(profile.cidade ?? "");
      setEstado(profile.estado ?? "");
      setSchoolId(profile.school_id ?? "");
    }
  }, [profile]);

  useEffect(() => {
    supabase.from("schools").select("id, name").order("name").then(({ data }) => {
      if (data) setSchools(data);
    });
  }, []);

  if (loading) return <div className="mx-auto max-w-2xl px-4 py-12 text-center text-muted-foreground">Carregando…</div>;
  if (!user || !profile) return <Navigate to="/" />;

  const save = async () => {
    setSaving(true);
    const { error } = await supabase.from("profiles").update({
      display_name: name, email: email || null, cidade, estado,
      school_id: profile.role === "escola" ? null : (schoolId || null),
    }).eq("id", profile.id);
    setSaving(false);
    if (error) {
      toast.error("Erro ao salvar.");
      return;
    }
    toast.success("Perfil atualizado.");
    setEditing(false);
    refreshProfile();
  };

  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 py-8 space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">Meu perfil</h1>
        <p className="text-sm text-muted-foreground">Gerencie os dados da sua conta.</p>
      </header>

      <div className="rounded-2xl border border-border bg-card p-6 space-y-4">
        <Row label="Tipo de conta" value={profile.role} />
        <Row label="Login" value={`@${profile.username ?? "—"}`} />

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">{profile.role === "escola" ? "Nome da escola" : "Nome"}</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} disabled={!editing} />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">E-mail</Label>
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={!editing} />
        </div>
        <div className="grid grid-cols-[1fr_120px] gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Cidade</Label>
            <Input value={cidade} onChange={(e) => setCidade(e.target.value)} disabled={!editing} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Estado</Label>
            <Select value={estado} onValueChange={setEstado} disabled={!editing}>
              <SelectTrigger><SelectValue placeholder="UF" /></SelectTrigger>
              <SelectContent className="max-h-64">
                {BR_STATES.map((uf) => <SelectItem key={uf} value={uf}>{uf}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
        {(profile.role === "professor" || profile.role === "aluno") && (
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Escola vinculada</Label>
            <Select value={schoolId} onValueChange={setSchoolId} disabled={!editing}>
              <SelectTrigger><SelectValue placeholder="Nenhuma" /></SelectTrigger>
              <SelectContent>
                {schools.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          {editing ? (
            <>
              <Button variant="outline" onClick={() => setEditing(false)}>Cancelar</Button>
              <Button onClick={save} disabled={saving}>Salvar</Button>
            </>
          ) : (
            <Button onClick={() => setEditing(true)}>Editar</Button>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-center text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium capitalize">{value}</span>
    </div>
  );
}

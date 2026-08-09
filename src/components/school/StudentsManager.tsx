import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, KeyRound, Pencil, Plus, Trash2, Users, Copy } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Student {
  id: string;
  display_name: string | null;
  username: string | null;
  email: string | null;
  cidade: string | null;
}

type Action =
  | { type: "create"; schoolId: string }
  | { type: "edit"; student: Student }
  | { type: "reset"; student: Student }
  | null;

export function StudentsManager({ schoolId }: { schoolId: string }) {
  const qc = useQueryClient();
  const [action, setAction] = useState<Action>(null);
  const [deleting, setDeleting] = useState<Student | null>(null);
  const [revealedPassword, setRevealedPassword] = useState<{ username: string; password: string } | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["school-students", schoolId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, display_name, username, email, cidade, user_type")
        .eq("school_id", schoolId)
        .eq("user_type", "aluno")
        .order("display_name");
      if (error) throw error;
      return ((data ?? []) as Array<Student & { user_type: string }>).map(({ user_type: _u, ...s }) => s);
    },
  });

  const students = data ?? [];

  const callFunction = async (op: string, payload: Record<string, unknown>) => {
    const { data, error } = await supabase.functions.invoke("school-users", { body: { op, ...payload } });
    if (error) throw new Error(error.message);
    if (data?.error) throw new Error(data.error);
    return data as { password?: string; userId?: string };
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await callFunction("delete", { userId: deleting.id, schoolId });
      toast.success("Aluno removido.");
      qc.invalidateQueries({ queryKey: ["school-students", schoolId] });
    } catch (err) {
      toast.error((err as Error).message || "Não foi possível remover.");
    } finally {
      setDeleting(null);
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Users className="h-4 w-4 text-primary" /> Alunos ({students.length})
          </h2>
          <p className="text-xs text-muted-foreground">Crie, edite e remova alunos da sua escola.</p>
        </div>
        <Button size="sm" onClick={() => setAction({ type: "create", schoolId })}>
          <Plus className="mr-1 h-4 w-4" /> Novo aluno
        </Button>
      </div>

      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        {isLoading ? (
          <div className="p-6 text-center text-sm text-muted-foreground">Carregando…</div>
        ) : students.length === 0 ? (
          <div className="p-6 text-center text-sm text-muted-foreground">Nenhum aluno cadastrado.</div>
        ) : (
          <ul className="divide-y divide-border">
            {students.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <div className="font-semibold truncate">{s.display_name ?? "—"}</div>
                  <div className="text-xs text-muted-foreground truncate">
                    @{s.username ?? "—"}{s.email ? ` • ${s.email}` : ""}
                  </div>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setAction({ type: "edit", student: s })} aria-label="Editar">
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setAction({ type: "reset", student: s })} aria-label="Resetar senha">
                    <KeyRound className="h-4 w-4" />
                  </Button>
                  <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => setDeleting(s)} aria-label="Excluir">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {action?.type === "create" && (
        <StudentEditor
          schoolId={action.schoolId}
          onClose={() => setAction(null)}
          onCreated={(payload) => setRevealedPassword(payload)}
        />
      )}
      {action?.type === "edit" && (
        <StudentEditor
          schoolId={schoolId}
          existing={action.student}
          onClose={() => setAction(null)}
        />
      )}
      {action?.type === "reset" && (
        <ResetPasswordDialog
          student={action.student}
          schoolId={schoolId}
          onClose={() => setAction(null)}
          onDone={(payload) => setRevealedPassword(payload)}
        />
      )}
      {deleting && (
        <AlertDialog open onOpenChange={(o) => !o && setDeleting(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remover aluno?</AlertDialogTitle>
              <AlertDialogDescription>
                A conta de <strong>{deleting.display_name ?? deleting.username}</strong> será excluída permanentemente.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete}>Excluir</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
      {revealedPassword && (
        <PasswordRevealDialog payload={revealedPassword} onClose={() => setRevealedPassword(null)} />
      )}
    </section>
  );
}

function StudentEditor({
  schoolId, existing, onClose, onCreated,
}: {
  schoolId: string;
  existing?: Student;
  onClose: () => void;
  onCreated?: (p: { username: string; password: string }) => void;
}) {
  const qc = useQueryClient();
  const isCreate = !existing;
  const [displayName, setDisplayName] = useState(existing?.display_name ?? "");
  const [username, setUsername] = useState(existing?.username ?? "");
  const [email, setEmail] = useState(existing?.email ?? "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim() || !username.trim()) {
      toast.error("Nome e usuário obrigatórios.");
      return;
    }
    setSaving(true);
    try {
      if (isCreate) {
        const { data, error } = await supabase.functions.invoke("school-users", {
          body: {
            op: "create",
            schoolId,
            displayName: displayName.trim(),
            username: username.trim(),
            email: email.trim() || null,
            password: password.trim() || null,
          },
        });
        if (error) throw new Error(error.message);
        if (data?.error) throw new Error(data.error);
        toast.success("Aluno criado.");
        if (data?.password) onCreated?.({ username: username.trim(), password: data.password });
      } else {
        const { data, error } = await supabase.functions.invoke("school-users", {
          body: {
            op: "update",
            userId: existing!.id,
            schoolId,
            displayName: displayName.trim(),
            username: username.trim(),
            email: email.trim() || null,
          },
        });
        if (error) throw new Error(error.message);
        if (data?.error) throw new Error(data.error);
        toast.success("Aluno atualizado.");
      }
      qc.invalidateQueries({ queryKey: ["school-students", schoolId] });
      onClose();
    } catch (err) {
      toast.error((err as Error).message || "Erro ao salvar.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isCreate ? "Novo aluno" : "Editar aluno"}</DialogTitle>
          <DialogDescription>
            {isCreate
              ? "A senha será exibida uma única vez após a criação. Copie e entregue ao aluno."
              : "Atualize os dados básicos do aluno."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label>Nome completo</Label>
            <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} required maxLength={120} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Usuário (login)</Label>
              <Input value={username} onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s+/g, ""))} required maxLength={40} />
            </div>
            <div className="space-y-2">
              <Label>Email (opcional)</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
          </div>
          {isCreate && (
            <div className="space-y-2">
              <Label>Senha inicial (opcional — gerada automaticamente se vazio)</Label>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={6}
                />
                <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute inset-y-0 right-2 grid place-items-center text-muted-foreground" aria-label="Mostrar senha">
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={saving}>{saving ? "Salvando..." : isCreate ? "Criar" : "Salvar"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ResetPasswordDialog({
  student, schoolId, onClose, onDone,
}: { student: Student; schoolId: string; onClose: () => void; onDone: (p: { username: string; password: string }) => void }) {
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data, error } = await supabase.functions.invoke("school-users", {
        body: { op: "reset", userId: student.id, schoolId, password: password.trim() || null },
      });
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);
      onClose();
      if (data?.password) onDone({ username: student.username ?? "", password: data.password });
      toast.success("Senha redefinida.");
    } catch (err) {
      toast.error((err as Error).message || "Erro ao redefinir.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Redefinir senha</DialogTitle>
          <DialogDescription>
            Aluno: <strong>{student.display_name ?? student.username}</strong>. A nova senha será mostrada uma única vez.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label>Nova senha (opcional — gerada se vazio)</Label>
            <Input type="text" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} placeholder="Deixe em branco para gerar" />
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={saving}>{saving ? "Redefinindo..." : "Redefinir"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PasswordRevealDialog({
  payload, onClose,
}: { payload: { username: string; password: string }; onClose: () => void }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`Usuário: ${payload.username}\nSenha: ${payload.password}`);
      toast.success("Copiado.");
    } catch {
      toast.error("Não foi possível copiar.");
    }
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Credenciais do aluno</DialogTitle>
          <DialogDescription>
            Esta é a única vez em que a senha será exibida. Copie e entregue ao aluno em local seguro.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 rounded-xl bg-muted/40 p-4 font-mono text-sm">
          <div><span className="text-muted-foreground">Usuário:</span> <strong>{payload.username}</strong></div>
          <div><span className="text-muted-foreground">Senha:</span> <strong>{payload.password}</strong></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={copy}><Copy className="mr-1 h-4 w-4" /> Copiar</Button>
          <Button onClick={onClose}>Fechar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

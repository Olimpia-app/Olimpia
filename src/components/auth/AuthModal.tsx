import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Eye, EyeOff, School, GraduationCap, BookOpen, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

type AccountType = "escola" | "professor" | "aluno";

interface AuthModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const BR_STATES = [
  "AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO",
];

export function AuthModal({ open, onOpenChange }: AuthModalProps) {
  const [tab, setTab] = useState<"login" | "signup">("login");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Acesso à plataforma</DialogTitle>
          <DialogDescription>Entre na sua conta ou crie uma nova.</DialogDescription>
        </DialogHeader>
        <Tabs value={tab} onValueChange={(v) => setTab(v as "login" | "signup")}>
          <TabsList className="grid grid-cols-2 w-full">
            <TabsTrigger value="login">Entrar</TabsTrigger>
            <TabsTrigger value="signup">Cadastrar</TabsTrigger>
          </TabsList>
          <TabsContent value="login" className="pt-4">
            <LoginForm onSuccess={() => onOpenChange(false)} />
          </TabsContent>
          <TabsContent value="signup" className="pt-4">
            <SignupForm onSuccess={() => onOpenChange(false)} />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

function LoginForm({ onSuccess }: { onSuccess: () => void }) {
  const { refreshProfile } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resolveLoginEmail = (identifier: string) => {
    const clean = identifier.trim().toLowerCase();
    if (!clean) return "";
    if (clean.endsWith("@olimpia.internal")) return clean;
    return clean.includes("@") ? clean : `${clean}@olimpia.internal`;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const email = resolveLoginEmail(username);
      const { error: signErr } = await supabase.auth.signInWithPassword({ email, password });
      if (signErr) {
        setError("Credenciais inválidas.");
        return;
      }
      toast.success("Bem-vindo de volta!");
      await refreshProfile();
      onSuccess();
    } catch (err) {
      console.error(err);
      setError("Erro ao entrar. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="login-user">Usuário</Label>
        <Input id="login-user" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="login-pass">Senha</Label>
        <div className="relative">
          <Input
            id="login-pass"
            type={showPass ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
          <button
            type="button"
            onClick={() => setShowPass((s) => !s)}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground"
            aria-label="Mostrar senha"
          >
            {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Button type="submit" className="w-full" disabled={loading}>
        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Entrar
      </Button>
    </form>
  );
}

function SignupForm({ onSuccess }: { onSuccess: () => void }) {
  const { refreshProfile } = useAuth();
  const [type, setType] = useState<AccountType>("escola");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [email, setEmail] = useState("");
  const [cidade, setCidade] = useState("");
  const [estado, setEstado] = useState("");
  const [schoolId, setSchoolId] = useState<string>("");
  const [schools, setSchools] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (type === "professor" || type === "aluno") {
      supabase.from("schools").select("id, name").order("name").then(({ data }) => {
        if (data) setSchools(data);
      });
    }
  }, [type]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanUser = username.trim().toLowerCase();
    if (!/^[a-z0-9_.-]+$/.test(cleanUser)) {
      setError("O login pode conter apenas letras minúsculas, números, '.', '-' e '_'.");
      return;
    }
    if (password !== confirmPass) {
      setError("As senhas não coincidem.");
      return;
    }
    if (password.length < 6) {
      setError("A senha deve ter pelo menos 6 caracteres.");
      return;
    }

    setLoading(true);
    try {
      const emailInternal = `${cleanUser}@olimpia.internal`;
      const { data: signupData, error: signupErr } = await supabase.auth.signUp({
        email: emailInternal,
        password,
        options: {
          data: {
            username: cleanUser,
            display_name: name.trim(),
            email_real: email.trim() || null,
            user_type: type,
            cidade: cidade.trim(),
            estado,
            school_id: type !== "escola" && schoolId ? schoolId : null,
          },
        },
      });
      if (signupErr) {
        setError(signupErr.message);
        return;
      }

      if (!signupData.session) {
        const { error: loginErr } = await supabase.auth.signInWithPassword({
          email: emailInternal,
          password,
        });
        if (loginErr) {
          setError("Conta criada, mas o login automático falhou. Tente entrar novamente.");
          return;
        }
      }

      toast.success("Conta criada com sucesso!");
      await refreshProfile();
      onSuccess();
    } catch (err) {
      console.error(err);
      setError("Erro ao cadastrar. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
      <div className="space-y-2">
        <Label>Tipo de conta</Label>
        <div className="grid grid-cols-3 gap-2">
          <TypeCard active={type === "escola"} onClick={() => setType("escola")} icon={School} label="Escola" />
          <TypeCard active={type === "professor"} onClick={() => setType("professor")} icon={GraduationCap} label="Professor" />
          <TypeCard active={type === "aluno"} onClick={() => setType("aluno")} icon={BookOpen} label="Aluno" />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="su-name">{type === "escola" ? "Nome da escola" : "Nome completo"}</Label>
        <Input id="su-name" value={name} onChange={(e) => setName(e.target.value)} required />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="su-user">Login</Label>
          <Input id="su-user" value={username} onChange={(e) => setUsername(e.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="su-email">E-mail</Label>
          <Input id="su-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="su-pass">Senha</Label>
          <Input id="su-pass" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="su-pass2">Confirmar senha</Label>
          <Input id="su-pass2" type="password" value={confirmPass} onChange={(e) => setConfirmPass(e.target.value)} required />
        </div>
      </div>

      <div className="grid grid-cols-[1fr_120px] gap-3">
        <div className="space-y-2">
          <Label htmlFor="su-cidade">Cidade</Label>
          <Input id="su-cidade" value={cidade} onChange={(e) => setCidade(e.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label>Estado</Label>
          <Select value={estado} onValueChange={setEstado} required>
            <SelectTrigger><SelectValue placeholder="UF" /></SelectTrigger>
            <SelectContent className="max-h-64">
              {BR_STATES.map((uf) => <SelectItem key={uf} value={uf}>{uf}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      {(type === "professor" || type === "aluno") && (
        <div className="space-y-2">
          <Label>Escola vinculada (opcional)</Label>
          <Select value={schoolId} onValueChange={setSchoolId}>
            <SelectTrigger><SelectValue placeholder="Selecione uma escola" /></SelectTrigger>
            <SelectContent>
              {schools.length === 0 && <div className="px-2 py-1.5 text-sm text-muted-foreground">Nenhuma escola cadastrada</div>}
              {schools.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}
      <Button type="submit" className="w-full" disabled={loading}>
        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Criar conta
      </Button>
    </form>
  );
}

function TypeCard({
  active, onClick, icon: Icon, label,
}: { active: boolean; onClick: () => void; icon: React.ComponentType<{ className?: string }>; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-col items-center gap-1 rounded-lg border p-3 text-xs transition-colors ${
        active ? "border-primary bg-primary/5 text-foreground" : "border-border text-muted-foreground hover:bg-accent"
      }`}
    >
      <Icon className="h-5 w-5" />
      {label}
    </button>
  );
}

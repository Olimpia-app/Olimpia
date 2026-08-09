import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { User, LogOut, School, GraduationCap, BookOpen, ShieldCheck, UserCircle, Building2, Sliders } from "lucide-react";
import { useAuth, type AppRole } from "@/hooks/useAuth";
import { AuthModal } from "./AuthModal";
import { toast } from "sonner";

const ROLE_META: Record<AppRole, { label: string; icon: React.ComponentType<{ className?: string }>; bg: string; text: string }> = {
  admin: { label: "Admin", icon: ShieldCheck, bg: "bg-amber-500/15", text: "text-amber-700 dark:text-amber-300" },
  escola: { label: "Escola", icon: School, bg: "bg-blue-500/15", text: "text-blue-700 dark:text-blue-300" },
  professor: { label: "Professor", icon: GraduationCap, bg: "bg-emerald-500/15", text: "text-emerald-700 dark:text-emerald-300" },
  aluno: { label: "Aluno", icon: BookOpen, bg: "bg-violet-500/15", text: "text-violet-700 dark:text-violet-300" },
  user: { label: "Usuário", icon: UserCircle, bg: "bg-muted", text: "text-muted-foreground" },
};

function initials(name: string | null | undefined) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() ?? "").join("") || "?";
}

export function UserMenu() {
  const { user, profile, signOut, loading } = useAuth();
  const [open, setOpen] = useState(false);

  if (loading) return <div className="h-9 w-20 rounded-md bg-muted animate-pulse" />;

  if (!user) {
    return (
      <>
        <Button variant="outline" size="sm" onClick={() => setOpen(true)} className="gap-2">
          <User className="h-4 w-4" />
          <span className="hidden sm:inline">Entrar</span>
        </Button>
        <AuthModal open={open} onOpenChange={setOpen} />
      </>
    );
  }

  const meta = ROLE_META[profile?.role ?? "user"];
  const Icon = meta.icon;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex items-center gap-2 rounded-full pl-2 pr-1 py-1 hover:bg-accent transition-colors">
          <span className={`hidden sm:inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${meta.bg} ${meta.text}`}>
            <Icon className="h-3 w-3" />
            {meta.label}
          </span>
          <span className={`grid h-8 w-8 place-items-center rounded-full text-xs font-semibold ${meta.bg} ${meta.text}`}>
            {initials(profile?.display_name)}
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>
          <div className="flex flex-col">
            <span className="text-sm font-semibold">{profile?.display_name ?? "Usuário"}</span>
            <span className="text-xs text-muted-foreground">@{profile?.username ?? "—"}</span>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/profile"><UserCircle className="mr-2 h-4 w-4" />Meu perfil</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/preferences"><Sliders className="mr-2 h-4 w-4" />Configurações</Link>
        </DropdownMenuItem>
        {profile?.role === "escola" && (
          <DropdownMenuItem asChild>
            <Link to="/school-panel"><Building2 className="mr-2 h-4 w-4" />Painel da escola</Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={async () => {
            await signOut();
            toast.success("Você saiu da conta.");
          }}
        >
          <LogOut className="mr-2 h-4 w-4" />
          Sair
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

import { Link, useRouterState } from "@tanstack/react-router";
import { CalendarDays, LayoutGrid, Medal, Settings, Sparkles } from "lucide-react";
import { motion, LayoutGroup } from "framer-motion";
import { ThemeToggle } from "./ThemeToggle";
import { UserMenu } from "@/components/auth/UserMenu";
import { useAuth } from "@/hooks/useAuth";

const baseNavItems = [
  { to: "/" as const, label: "Dashboard", icon: Sparkles, exact: true },
  { to: "/calendar" as const, label: "Calendário", icon: CalendarDays, exact: false },
  { to: "/olympiads" as const, label: "Olimpíadas", icon: LayoutGrid, exact: false },
];
const settingsNavItem = { to: "/settings" as const, label: "Ajustes", icon: Settings, exact: false };

function isActive(pathname: string, to: string, exact: boolean) {
  return exact ? pathname === to : pathname === to || pathname.startsWith(to + "/");
}

export function AppHeader() {
  const { profile, user } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const hideSettings = !!user && profile?.role === "aluno" && !!profile?.school_id;
  const navItems = hideSettings ? baseNavItems : [...baseNavItems, settingsNavItem];

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--hairline)] bg-background/75 backdrop-blur-md supports-[backdrop-filter]:bg-background/55">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div
            className="grid h-9 w-9 aspect-square shrink-0 place-items-center rounded-full bg-brand-gradient text-white shadow-[var(--shadow-soft)] transition-all duration-300 group-hover:scale-110 group-hover:shadow-[0_0_0_3px_color-mix(in_oklab,var(--brand-from)_25%,transparent),0_0_28px_4px_color-mix(in_oklab,var(--brand-from)_55%,transparent)]"
          >
            <Medal aria-hidden className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <div className="text-base font-semibold tracking-tight transition-colors duration-300 group-hover:text-primary">
              Olímpia
            </div>
            <div className="hidden sm:block text-[11px] text-muted-foreground">Plataforma de olimpíadas</div>
          </div>
        </Link>

        <LayoutGroup id="header-nav">
          <nav className="hidden md:flex items-center gap-0.5 p-1">
            {navItems.map((item) => {
              const active = isActive(pathname, item.to, item.exact);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="relative px-3.5 py-1.5 text-sm font-medium rounded-full"
                >
                  {active && (
                    <motion.span
                      layoutId="nav-pill"
                      className="absolute inset-0 rounded-full bg-[image:var(--gradient-primary)] shadow-[0_1px_2px_oklch(0_0_0_/_0.10),0_6px_18px_-8px_color-mix(in_oklab,var(--brand-to)_60%,transparent)]"
                      transition={{ type: "spring", stiffness: 380, damping: 32, mass: 0.6 }}
                    />
                  )}
                  <span
                    className={
                      "relative z-10 transition-colors duration-200 " +
                      (active ? "text-white" : "text-muted-foreground hover:text-foreground")
                    }
                  >
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <UserMenu />
          </div>
        </LayoutGroup>
      </div>
    </header>
  );
}

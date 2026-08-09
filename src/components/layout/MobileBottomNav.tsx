import { Link, useRouterState } from "@tanstack/react-router";
import { CalendarDays, LayoutGrid, Settings, Sparkles } from "lucide-react";
import { motion, LayoutGroup } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";

const baseNavItems = [
  { to: "/" as const, label: "Início", icon: Sparkles, exact: true },
  { to: "/calendar" as const, label: "Calendário", icon: CalendarDays, exact: false },
  { to: "/olympiads" as const, label: "Olimpíadas", icon: LayoutGrid, exact: false },
];
const settingsNavItem = { to: "/settings" as const, label: "Ajustes", icon: Settings, exact: false };

function isActive(pathname: string, to: string, exact: boolean) {
  return exact ? pathname === to : pathname === to || pathname.startsWith(to + "/");
}

export function MobileBottomNav() {
  const { profile, user } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const hideSettings = !!user && profile?.role === "aluno" && !!profile?.school_id;
  const navItems = hideSettings ? baseNavItems : [...baseNavItems, settingsNavItem];

  return (
    <nav
      aria-label="Navegação"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--hairline)] bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/70 md:hidden"
      style={{ paddingBottom: "max(env(safe-area-inset-bottom), 0px)" }}
    >
      <LayoutGroup id="bottom-nav">
        <div
          className="mx-auto grid max-w-md gap-1 px-2 py-1.5"
          style={{ gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))` }}
        >
          {navItems.map((item) => {
            const active = isActive(pathname, item.to, item.exact);
            return (
              <Link
                key={item.to}
                to={item.to}
                className="relative flex flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1.5 text-[11px] font-medium"
              >
                {active && (
                  <motion.span
                    layoutId="bottom-nav-pill"
                    className="absolute inset-0 rounded-xl bg-[image:var(--gradient-primary)] opacity-95"
                    transition={{ type: "spring", stiffness: 380, damping: 32, mass: 0.6 }}
                  />
                )}
                <item.icon
                  className={
                    "relative z-10 h-5 w-5 transition-colors " +
                    (active ? "text-white" : "text-muted-foreground")
                  }
                />
                <span
                  className={
                    "relative z-10 transition-colors " +
                    (active ? "text-white" : "text-muted-foreground")
                  }
                >
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </LayoutGroup>
    </nav>
  );
}

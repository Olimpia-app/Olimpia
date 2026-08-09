import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Heart,
  CalendarDays,
  Calculator,
  Cpu,
  FlaskConical,
  Landmark,
  Languages,
  Leaf,
  LayoutGrid,
  Palette,
} from "lucide-react";
import { useEffect } from "react";
import { FaqSection } from "@/components/dashboard/FaqSection";
import { SummaryCards } from "@/components/dashboard/SummaryCards";
import { UpcomingTimeline } from "@/components/dashboard/UpcomingTimeline";
import { DailyMessageCard } from "@/components/dashboard/DailyMessageCard";
import { AnnouncementsCard } from "@/components/dashboard/AnnouncementsCard";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  component: Dashboard,
});

function Dashboard() {
  useEffect(() => {
    document.title = "Olímpia — Painel de olimpíadas científicas";
  }, []);
  
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 space-y-12 animate-fade-in-up">
      <section className="relative overflow-hidden rounded-3xl border border-[var(--hairline)] bg-gradient-to-br from-primary/8 via-card to-card p-8 sm:p-12 shadow-[var(--shadow-elegant)]">
        {/* Ambient glows */}
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary/25 blur-3xl pointer-events-none" />
        <div className="absolute -left-20 bottom-[-4rem] h-64 w-64 rounded-full bg-[oklch(0.72_0.18_300/0.18)] blur-3xl pointer-events-none" />
        {/* Subtle grid */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)",
            backgroundSize: "32px 32px",
            maskImage: "radial-gradient(circle at 70% 30%, black, transparent 70%)",
          }}
        />
        {/* Floating knowledge-area icons — confined to the right column so they never sit behind the headline */}
        <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 hidden lg:block w-[42%] overflow-hidden">
          <Calculator className="absolute right-[12%] top-[14%] h-10 w-10 text-[var(--cat-math)] opacity-25 rotate-[-8deg]" />
          <FlaskConical className="absolute right-[58%] top-[10%] h-9 w-9 text-[var(--cat-nature)] opacity-25 rotate-[10deg]" />
          <Cpu className="absolute right-[24%] bottom-[18%] h-11 w-11 text-[var(--cat-tech)] opacity-25 rotate-[6deg]" />
          <Landmark className="absolute right-[68%] bottom-[14%] h-9 w-9 text-[var(--cat-humanities)] opacity-25 rotate-[-4deg]" />
          <Languages className="absolute right-[8%] bottom-[36%] h-8 w-8 text-[var(--cat-languages)] opacity-25 rotate-[12deg]" />
          <Leaf className="absolute right-[44%] top-[44%] h-9 w-9 text-[var(--cat-environment)] opacity-30 rotate-[-12deg]" />
          <Palette className="absolute right-[78%] top-[28%] h-8 w-8 text-[var(--cat-arts)] opacity-25 rotate-[8deg]" />
        </div>
        <div className="relative max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/80 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
            Calendário 2026 atualizado
          </div>
          <h1 className="mt-4 text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.05]">
            Todas as olimpíadas da sua escola, em um só lugar
          </h1>
          <p className="mt-4 text-base sm:text-lg text-muted-foreground leading-relaxed">
            Acompanhe inscrições, provas e resultados de mais de 50 olimpíadas científicas com calendário interativo e
            informações organizadas por categoria.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to="/calendar">
                <CalendarDays className="mr-2 h-4 w-4" />
                Ver calendário
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/olympiads">
                <LayoutGrid className="mr-2 h-4 w-4" />
                Explorar olimpíadas
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-muted-foreground">Visão geral</h2>
        <SummaryCards />
      </section>

      <DailyMessageCard />

      <AnnouncementsCard />

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-muted-foreground">Próximos eventos</h2>
          <Link
            to="/calendar"
            className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            Ver calendário completo
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <UpcomingTimeline />
      </section>

      <FaqSection />

      <footer className="border-t border-[var(--hairline)] pt-6 pb-2 text-center">
        <p className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
          Feito com
          <Heart className="h-4 w-4 fill-primary text-primary" aria-label="amor" />
          para estudantes
        </p>
      </footer>
    </div>
  );
}

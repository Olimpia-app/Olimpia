import { createFileRoute, redirect } from "@tanstack/react-router";
import { OlympiadEditor } from "@/components/admin/OlympiadEditor";
import { useAuth } from "@/hooks/useAuth";
import { canManageOlympiads } from "@/lib/permissions";
import { useEffect } from "react";

export const Route = createFileRoute("/olympiads/new")({
  component: NewPage,
});

function NewPage() {
  useEffect(() => {
    document.title = "Nova olimpíada — Olímpia";
  }, []);
  
  const { profile, loading } = useAuth();
  if (loading) return <div className="mx-auto max-w-4xl px-4 py-12 text-center text-muted-foreground">Carregando…</div>;
  if (!canManageOlympiads(profile)) {
    throw redirect({ to: "/olympiads" });
  }
  return <OlympiadEditor isNew />;
}

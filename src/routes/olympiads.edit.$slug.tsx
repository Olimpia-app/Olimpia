import { createFileRoute, redirect } from "@tanstack/react-router";
import { OlympiadEditor } from "@/components/admin/OlympiadEditor";
import { useAuth } from "@/hooks/useAuth";
import { useOlympiads } from "@/data/olympiadsRuntime";
import { canManageOlympiads } from "@/lib/permissions";
import { useEffect } from "react";

export const Route = createFileRoute("/olympiads/edit/$slug")({
  component: EditPage,
});

function EditPage() {
  const { slug } = Route.useParams();
  const { profile, loading } = useAuth();
  const { userOwned } = useOlympiads();
  
  useEffect(() => {
    document.title = "Editar olimpíada — Olímpia";
  }, []);
  
  if (loading) return <div className="mx-auto max-w-4xl px-4 py-12 text-center text-muted-foreground">Carregando…</div>;
  const owned = userOwned?.[slug];
  const allowed =
    profile?.role === "admin" ||
    (canManageOlympiads(profile) && !!owned && owned.owner_id === profile?.id);
  if (!allowed) {
    throw redirect({ to: "/olympiads/$slug", params: { slug } });
  }
  return <OlympiadEditor slug={slug} />;
}

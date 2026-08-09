import { useNavigate } from "@tanstack/react-router";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { OLYMPIADS_QUERY_KEY, useOlympiads } from "@/data/olympiadsRuntime";
import { canManageOlympiads } from "@/lib/permissions";

const FAB_CLASS =
  "!rounded-full h-14 w-14 sm:h-16 sm:w-16 p-0 shadow-[0_10px_30px_-8px_color-mix(in_oklab,var(--primary)_60%,transparent)] " +
  "hover:shadow-[0_14px_40px_-8px_color-mix(in_oklab,var(--primary)_75%,transparent)] transition-shadow ring-1 ring-primary/30";

export function AdminFabs({ mode, slug }: { mode: "list" | "detail"; slug?: string }) {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { userOwned, bySlug } = useOlympiads();
  const [confirmDel, setConfirmDel] = useState(false);

  const isAdmin = profile?.role === "admin";
  const owned = slug ? userOwned?.[slug] : undefined;
  const canEditThis = isAdmin || (!!owned && owned.owner_id === profile?.id);

  if (!canManageOlympiads(profile)) return null;
  if (mode === "detail" && !canEditThis) return null;
  if (typeof document === "undefined") return null;

  const handleDelete = async () => {
    if (!slug) return;
    if (owned && !isAdmin) {
      const { error } = await supabase.from("user_olympiads").delete().eq("id", owned.id);
      if (error) {
        toast.error("Erro ao excluir.");
        return;
      }
    } else {
      const { error } = await supabase
        .from("olympiad_overrides")
        .upsert({ slug, deleted: true, data: {} }, { onConflict: "slug" } as never);
      if (error) {
        toast.error("Erro ao excluir.");
        return;
      }
    }
    toast.success("Olimpíada excluída.");
    await qc.invalidateQueries({ queryKey: OLYMPIADS_QUERY_KEY });
    navigate({ to: "/olympiads" });
  };

  return createPortal(
    <>
      <div
        className="fixed right-4 sm:right-6 z-[60] flex flex-col gap-3 sm:gap-4"
        style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 5.5rem)" }}
      >
        {mode === "list" && (
          <Button
            size="icon"
            className={FAB_CLASS}
            onClick={() => navigate({ to: "/olympiads/new" })}
            aria-label="Nova olimpíada"
          >
            <Plus className="h-7 w-7" />
          </Button>
        )}
        {mode === "detail" && slug && (
          <>
            <Button
              size="icon"
              className={FAB_CLASS}
              onClick={() => navigate({ to: "/olympiads/edit/$slug", params: { slug } })}
              aria-label="Editar"
            >
              <Pencil className="h-6 w-6" />
            </Button>
            <Button
              size="icon"
              variant="destructive"
              className="!rounded-full h-14 w-14 sm:h-16 sm:w-16 p-0 shadow-[0_10px_30px_-8px_color-mix(in_oklab,var(--destructive)_60%,transparent)] transition-shadow ring-1 ring-destructive/30"
              onClick={() => setConfirmDel(true)}
              aria-label="Excluir"
            >
              <Trash2 className="h-6 w-6" />
            </Button>
          </>
        )}
      </div>
      <AlertDialog open={confirmDel} onOpenChange={setConfirmDel}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Excluir {slug ? (bySlug[slug]?.acronym ?? "olimpíada") : "olimpíada"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {owned && !isAdmin
                ? "Esta olimpíada criada por você será removida permanentemente. Esta ação não pode ser desfeita pelo site."
                : "Esta olimpíada ficará oculta para todos os usuários. Confirme para continuar."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Sim, excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>,
    document.body,
  );
}

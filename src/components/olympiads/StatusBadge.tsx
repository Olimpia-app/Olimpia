import { cn } from "@/lib/utils";
import type { StatusKey } from "@/data/types";
import { statusLabel } from "@/data/events";

const STYLES: Record<StatusKey, string> = {
  inscricoes_abertas: "bg-primary/10 text-primary border-primary/20",
  inscricoes_encerradas: "bg-muted text-muted-foreground border-border",
  inscricoes_em_breve: "bg-sky-500/10 text-sky-700 dark:text-sky-400 border-sky-500/20",
  perto_do_fim_das_inscricoes: "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20",
  escola_inscrita: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
  provas_em_breve: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30",
  resultados_em_breve: "bg-orange-500/15 text-orange-700 dark:text-orange-400 border-orange-500/30",
  em_andamento: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 border-cyan-500/20",
  encerrada: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
  a_definir: "bg-muted text-muted-foreground border-border",
  a_definir_confirmada: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-500/20",
  a_definir_2026_2: "bg-violet-500/10 text-violet-700 dark:text-violet-400 border-violet-500/20",
  a_definir_2027: "bg-muted text-muted-foreground border-border",
  a_confirmar: "bg-muted text-muted-foreground border-border",
};

export function StatusBadge({ status, className }: { status: StatusKey; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide",
        STYLES[status],
        className,
      )}
    >
      {statusLabel(status)}
    </span>
  );
}

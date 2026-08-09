import type { CategoryId } from "./categories";

export type EventType =
  | "inscricoes_inicio"
  | "inscricoes_fim"
  | "prova_1"
  | "prova_2"
  | "prova_3"
  | "classificados"
  | "resultados"
  | "premiacao"
  | "outro";

export const EVENT_TYPE_LABEL: Record<EventType, string> = {
  inscricoes_inicio: "Início de inscrições",
  inscricoes_fim: "Fim de inscrições",
  prova_1: "Prova — 1ª fase",
  prova_2: "Prova — 2ª fase",
  prova_3: "Prova — 3ª fase",
  classificados: "Divulgação de classificados",
  resultados: "Resultados",
  premiacao: "Premiação",
  outro: "Evento",
};

export const EVENT_TYPE_GROUP: Record<EventType, "inscricoes" | "provas" | "resultados" | "outro"> = {
  inscricoes_inicio: "inscricoes",
  inscricoes_fim: "inscricoes",
  prova_1: "provas",
  prova_2: "provas",
  prova_3: "provas",
  classificados: "resultados",
  resultados: "resultados",
  premiacao: "resultados",
  outro: "outro",
};

export interface OlympiadEvent {
  type: EventType;
  label?: string;
  /** ISO date YYYY-MM-DD */
  start: string;
  /** Inclusive end date (we render as multi-day if present) */
  end?: string;
}

export type StatusKey =
  | "inscricoes_abertas"
  | "inscricoes_encerradas"
  | "inscricoes_em_breve"
  | "perto_do_fim_das_inscricoes"
  | "escola_inscrita"
  | "provas_em_breve"
  | "resultados_em_breve"
  | "em_andamento"
  | "encerrada"
  | "a_definir"
  | "a_definir_confirmada"
  | "a_definir_2026_2"
  | "a_definir_2027"
  | "a_confirmar";

/** Statuses that visually mark the olympiad card as inactive/disabled */
export const DISABLED_STATUSES = new Set<StatusKey>([
  "inscricoes_encerradas",
  "a_definir",
  "a_definir_2026_2",
  "a_definir_2027",
  "a_confirmar",
]);

/**
 * Time-based "soon" badges shown alongside the base status.
 * Their visibility is controlled by per-type thresholds (in days) in the settings.
 */
export type SoonKey =
  | "inscricoes_em_breve"
  | "perto_do_fim_das_inscricoes"
  | "provas_em_breve"
  | "resultados_em_breve";

export type SoonThreshold = number | "off";

export type SoonThresholds = Record<SoonKey, SoonThreshold>;

export const DEFAULT_SOON_THRESHOLDS: SoonThresholds = {
  inscricoes_em_breve: 30,
  perto_do_fim_das_inscricoes: 10,
  provas_em_breve: 10,
  resultados_em_breve: 10,
};

export const SOON_THRESHOLD_OPTIONS: { value: SoonThreshold; label: string }[] = [
  { value: 5, label: "5 dias antes" },
  { value: 10, label: "10 dias antes" },
  { value: 20, label: "20 dias antes" },
  { value: 30, label: "1 mês antes" },
  { value: "off", label: "Não mostrar" },
];

export const SOON_LABEL: Record<SoonKey, string> = {
  inscricoes_em_breve: "Inscrições em breve",
  perto_do_fim_das_inscricoes: "Perto do fim das inscrições",
  provas_em_breve: "Provas em breve",
  resultados_em_breve: "Resultados em breve",
};

export interface Olympiad {
  slug: string;
  acronym: string;
  name: string;
  category: CategoryId;
  organizer?: string;
  audience?: string[];
  subjects?: string[];
  website?: string;
  regulation?: string;
  instagram?: string;
  youtube?: string;
  description?: string;
  events: OlympiadEvent[];
  /** Whether the school is enrolled by default */
  defaultEnrolled?: boolean;
  /** Manual status override on the data side (used for OBLI encerrada etc) */
  defaultStatus?: StatusKey;
  /** Whether this olympiad has a registration fee */
  hasFee?: boolean;
}

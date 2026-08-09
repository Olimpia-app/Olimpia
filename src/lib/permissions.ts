import type { AppProfile } from "@/hooks/useAuth";

/**
 * Quem pode criar/editar olimpíadas.
 * - admin: edita o catálogo global.
 * - escola / professor: cria olimpíadas próprias (visíveis para a escola).
 * - aluno ou usuário sem escola vinculada: cria olimpíadas pessoais.
 * - aluno vinculado a uma escola: não pode (gerenciado pela escola).
 */
export function canManageOlympiads(profile: AppProfile | null | undefined): boolean {
  if (!profile) return false;
  if (profile.role === "admin") return true;
  if (profile.role === "escola" || profile.role === "professor") return true;
  if ((profile.role === "aluno" || profile.role === "user") && !profile.school_id) return true;
  return false;
}

/** Escopo padrão das olimpíadas criadas por este perfil. */
export function defaultOlympiadScope(profile: AppProfile | null | undefined): "user" | "school" {
  if (profile?.role === "escola" || profile?.role === "professor") return "school";
  return "user";
}

import {
  Calculator,
  FlaskConical,
  Cpu,
  Landmark,
  Languages,
  Leaf,
  Palette,
  type LucideIcon,
} from "lucide-react";

export type CategoryId =
  | "math"
  | "nature"
  | "tech"
  | "humanities"
  | "languages"
  | "environment"
  | "arts";

export interface Category {
  id: CategoryId;
  label: string;
  shortLabel: string;
  /** CSS var name suffix used in --cat-* tokens */
  token: string;
  icon: LucideIcon;
}

export const CATEGORIES: Category[] = [
  { id: "math", label: "Matemática, Finanças e Negócios", shortLabel: "Matemática", token: "math", icon: Calculator },
  { id: "nature", label: "Ciências da Natureza", shortLabel: "Ciências da Natureza", token: "nature", icon: FlaskConical },
  { id: "tech", label: "Tecnologia e Inovação", shortLabel: "Tecnologia", token: "tech", icon: Cpu },
  { id: "humanities", label: "Ciências Humanas", shortLabel: "Humanas", token: "humanities", icon: Landmark },
  { id: "languages", label: "Linguagens", shortLabel: "Linguagens", token: "languages", icon: Languages },
  { id: "environment", label: "Energia, Sustentabilidade e Meio Ambiente", shortLabel: "Meio Ambiente", token: "environment", icon: Leaf },
  { id: "arts", label: "Artes e Projetos Interdisciplinares", shortLabel: "Artes", token: "arts", icon: Palette },
];

export const CATEGORY_BY_ID: Record<CategoryId, Category> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c]),
) as Record<CategoryId, Category>;

export function categoryColorVar(id: CategoryId) {
  return `var(--cat-${CATEGORY_BY_ID[id].token})`;
}
export function categorySoftVar(id: CategoryId) {
  return `var(--cat-${CATEGORY_BY_ID[id].token}-soft)`;
}
export function categoryFgVar(id: CategoryId) {
  return `var(--cat-${CATEGORY_BY_ID[id].token}-foreground)`;
}

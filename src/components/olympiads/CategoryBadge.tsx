import { CATEGORY_BY_ID, categoryColorVar, categoryFgVar, type CategoryId } from "@/data/categories";
import { cn } from "@/lib/utils";

interface Props {
  category: CategoryId;
  variant?: "solid" | "soft" | "dot";
  className?: string;
  short?: boolean;
}

export function CategoryBadge({ category, variant = "soft", className, short }: Props) {
  const cat = CATEGORY_BY_ID[category];
  const label = short ? cat.shortLabel : cat.label;

  if (variant === "dot") {
    return (
      <span className={cn("inline-flex items-center gap-2 text-xs font-medium text-muted-foreground", className)}>
        <span
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: categoryColorVar(category) }}
        />
        {label}
      </span>
    );
  }

  if (variant === "solid") {
    return (
      <span
        className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold", className)}
        style={{
          backgroundColor: categoryColorVar(category),
          color: categoryFgVar(category),
        }}
      >
        {label}
      </span>
    );
  }

  return (
    <span
      className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium", className)}
      style={{
        backgroundColor: `var(--cat-${cat.token}-soft)`,
        color: categoryColorVar(category),
      }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: categoryColorVar(category) }} />
      {label}
    </span>
  );
}

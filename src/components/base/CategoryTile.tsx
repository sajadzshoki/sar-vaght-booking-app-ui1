import type { Icon } from "@tabler/icons-react";
import { cn } from "@/utils/cn";

interface CategoryTileProps {
  icon?: Icon;
  /** 3D category illustration; used on customer category tiles instead of vector icons. */
  imageUrl?: string;
  label: string;
  /** Kept for management quick-access tiles; customer category tiles stay neutral. */
  tone?: "violet" | "health";
  selected?: boolean;
  onClick?: () => void;
}

/** Category or quick-access tile. Category tiles render a 3D PNG over a neutral card surface. */
export function CategoryTile({ icon: TileIcon, imageUrl, label, selected = false, onClick }: CategoryTileProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected || undefined}
      className={cn(
        "pressable flex w-full flex-col items-center justify-center rounded-md border bg-gradient-card shadow-card",
        imageUrl ? "min-h-20 gap-1 px-1 py-2" : "min-h-20 gap-1.5 px-1 py-3",
        selected ? "border-primary bg-surface-2" : "border-border",
      )}
    >
      {imageUrl ? (
        <img src={imageUrl} alt="" width={48} height={48} className="size-11 object-contain" />
      ) : (
        TileIcon && <TileIcon className="icon-xl icon-gradient" aria-hidden="true" />
      )}
      <span className={cn("whitespace-nowrap text-small", selected ? "font-bold text-primary" : "text-text")}>
        {label}
      </span>
    </button>
  );
}

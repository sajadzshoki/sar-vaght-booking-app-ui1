import allImage from "@/assets/media/categories/all.png";
import sportImage from "@/assets/media/categories/sport.png";
import barberImage from "@/assets/media/categories/barber.png";
import healthImage from "@/assets/media/categories/health.png";
import carImage from "@/assets/media/categories/car.png";
import type { CategoryIcon } from "@/types/domain";

const images: Record<CategoryIcon, string> = {
  grid: allImage,
  barbell: sportImage,
  scissors: barberImage,
  heart: healthImage,
  car: carImage,
};

/** Soft 3D PNG illustration for every category kind, including «همه» (grid). */
export function categoryImage(icon: CategoryIcon): string {
  return images[icon] ?? allImage;
}

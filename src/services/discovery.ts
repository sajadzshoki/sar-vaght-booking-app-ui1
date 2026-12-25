import type { AmenityKey, Business, SarVaghtDb } from "@/types/domain";
import { formatDecimal, formatNumber, getUpcomingDateKeys } from "@/lib/format";

export function formatKm(km: number): string {
  return km % 1 === 0 ? formatNumber(km) : formatDecimal(km);
}
import { getBusinessRatingAndCount, getDayTimeSlots, isBusinessOpenAt } from "./queries";

export type SearchSort = "nearest" | "topRated" | "mostReviewed" | "cheapest";
export type DepositFilter = "all" | "deposit" | "noDeposit";
export type AvailabilityFilter = "any" | "today" | "date";

export interface SearchFilters {
  categoryId: string;
  cityId: string;
  neighborhoodId: string | null;
  maxDistanceKm: number; // 0 = unlimited
  minRating: number; // 0 = unlimited
  minPrice: number; // Toman, 0 = unlimited
  maxPrice: number; // Toman, 0 = unlimited
  openNow: boolean;
  availability: AvailabilityFilter;
  availabilityDate: string; // Tehran YYYY-MM-DD used when availability === "date"
  onlineOnly: boolean;
  deposit: DepositFilter;
  amenities: AmenityKey[];
  sort: SearchSort;
}

export const filterAmenityKeys: AmenityKey[] = ["wifi", "parking", "refreshments", "card_payment"];

export function todayDateKey(serverTime: string): string {
  return getUpcomingDateKeys(serverTime, 1)[0]?.dateKey ?? serverTime.slice(0, 10);
}

export function defaultSearchFilters(cityId: string, serverTime: string): SearchFilters {
  const days = getUpcomingDateKeys(serverTime, 7);
  return {
    categoryId: "all",
    cityId,
    neighborhoodId: null,
    maxDistanceKm: 0,
    minRating: 0,
    minPrice: 0,
    maxPrice: 0,
    openNow: false,
    availability: "any",
    availabilityDate: days[1]?.dateKey ?? days[0]?.dateKey ?? serverTime.slice(0, 10),
    onlineOnly: false,
    deposit: "all",
    amenities: [],
    sort: "nearest",
  };
}

export function minActiveServicePrice(db: SarVaghtDb, businessId: string): number {
  const prices = db.services.filter((s) => s.businessId === businessId && s.active).map((s) => s.price);
  return prices.length ? Math.min(...prices) : Number.MAX_SAFE_INTEGER;
}

export function matchesPriceRange(db: SarVaghtDb, b: Business, min: number, max: number): boolean {
  if (!min && !max) return true;
  return db.services.some(
    (s) => s.businessId === b.id && s.active && (!min || s.price >= min) && (!max || s.price <= max),
  );
}

export function hasSlotOnDate(db: SarVaghtDb, business: Business, dateKey: string): boolean {
  if (!dateKey) return false;
  const services = db.services.filter((s) => s.businessId === business.id && s.active);
  for (const service of services) {
    const slots = getDayTimeSlots(db, business.id, dateKey, service.durationMinutes, service.id);
    if (slots.some((slot) => slot.available)) return true;
  }
  return false;
}

export function countActiveFilters(f: SearchFilters, defaultCityId: string): number {
  let count = 0;
  if (f.categoryId !== "all") count += 1;
  if (f.cityId !== defaultCityId) count += 1;
  if (f.neighborhoodId) count += 1;
  if (f.maxDistanceKm > 0) count += 1;
  if (f.minRating > 0) count += 1;
  if (f.minPrice > 0 || f.maxPrice > 0) count += 1;
  if (f.openNow) count += 1;
  if (f.availability !== "any") count += 1;
  if (f.onlineOnly) count += 1;
  if (f.deposit !== "all") count += 1;
  count += f.amenities.length;
  if (f.sort !== "nearest") count += 1;
  return count;
}

/** Single source of truth for SearchScreen results and the filter sheet's live result count. */
export function filterBusinesses(db: SarVaghtDb, query: string, f: SearchFilters): Business[] {
  const q = query.trim().toLowerCase();
  const today = todayDateKey(db.serverTime);
  const targetDate = f.availability === "today" ? today : f.availabilityDate;

  const results = db.businesses.filter((b) => {
    if (b.status !== "active") return false;
    if (f.cityId && b.cityId !== f.cityId) return false;
    if (f.neighborhoodId && b.neighborhoodId !== f.neighborhoodId) return false;
    if (f.categoryId !== "all" && b.categoryId !== f.categoryId) return false;
    if (f.maxDistanceKm > 0 && b.distanceKm > f.maxDistanceKm) return false;
    if (f.minRating > 0 && getBusinessRatingAndCount(db, b).rating < f.minRating) return false;
    if (!matchesPriceRange(db, b, f.minPrice, f.maxPrice)) return false;
    if (f.openNow && !isBusinessOpenAt(b, db.serverTime)) return false;
    if (f.availability !== "any" && !hasSlotOnDate(db, b, targetDate)) return false;
    if (f.onlineOnly && !b.amenities.includes("online_booking")) return false;
    if (f.deposit === "deposit" && b.paymentPolicy !== "deposit") return false;
    if (f.deposit === "noDeposit" && b.paymentPolicy === "deposit") return false;
    if (f.amenities.length && !f.amenities.every((a) => b.amenities.includes(a))) return false;

    if (q) {
      const nbName = db.neighborhoods.find((n) => n.id === b.neighborhoodId)?.name ?? "";
      const bizServices = db.services.filter((s) => s.businessId === b.id && s.active);
      const hit =
        b.name.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q) ||
        nbName.toLowerCase().includes(q) ||
        bizServices.some((s) => s.name.toLowerCase().includes(q));
      if (!hit) return false;
    }
    return true;
  });

  const cache = new Map<string, { rating: number; reviewCount: number }>();
  const stats = (b: Business) => {
    let s = cache.get(b.id);
    if (!s) {
      s = getBusinessRatingAndCount(db, b);
      cache.set(b.id, s);
    }
    return s;
  };

  return results.sort((a, b) => {
    switch (f.sort) {
      case "topRated":
        return stats(b).rating - stats(a).rating || stats(b).reviewCount - stats(a).reviewCount;
      case "mostReviewed":
        return stats(b).reviewCount - stats(a).reviewCount || stats(b).rating - stats(a).rating;
      case "cheapest":
        return minActiveServicePrice(db, a.id) - minActiveServicePrice(db, b.id);
      default:
        return a.distanceKm - b.distanceKm;
    }
  });
}

import { IconAdjustmentsHorizontal, IconMapPin, IconSearch, IconX } from "@tabler/icons-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/base/Button";
import { BusinessCard } from "@/components/base/BusinessCard";
import { CategoryTile } from "@/components/base/CategoryTile";
import { Chip } from "@/components/base/Chip";
import { SearchField } from "@/components/base/SearchField";
import { ListState } from "@/components/shared/ListState";
import { PageHeader } from "@/components/shared/PageHeader";
import { t } from "@/i18n";
import { categoryImage } from "@/lib/categoryImage";
import { formatDecimal, formatJalaliDayMonth, formatNumber, getUpcomingDateKeys } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { defaultSearchFilters, filterBusinesses, formatKm, type SearchFilters } from "@/services/discovery";
import { getBusinessRatingAndCount } from "@/services/queries";
import { useDb } from "@/services/store";
import { SearchFiltersSheet } from "./SearchFiltersSheet";

interface SearchScreenProps {
  initialCategoryId?: string;
  initialSort?: "nearest" | "topRated";
  onOpenBusiness: (businessId: string) => void;
  onToggleFavorite: (businessId: string) => void;
  onOpenCityPicker: () => void;
}

export function SearchScreen({
  initialCategoryId = "all",
  initialSort = "nearest",
  onOpenBusiness,
  onToggleFavorite,
  onOpenCityPicker,
}: SearchScreenProps) {
  const db = useDb();
  const initialCity = db.selectedCityId || db.cities[0]?.id || "";

  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<SearchFilters>(() => ({
    ...defaultSearchFilters(initialCity, db.serverTime),
    categoryId: initialCategoryId,
    sort: initialSort === "topRated" ? "topRated" : "nearest",
    neighborhoodId: db.selectedNeighborhoodId,
  }));
  const [draft, setDraft] = useState<SearchFilters>(filters);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Follow the global city selection when it is changed through the city picker chip.
  const [lastGlobalCity, setLastGlobalCity] = useState({ city: db.selectedCityId, nb: db.selectedNeighborhoodId });
  if (lastGlobalCity.city !== db.selectedCityId || lastGlobalCity.nb !== db.selectedNeighborhoodId) {
    setLastGlobalCity({ city: db.selectedCityId, nb: db.selectedNeighborhoodId });
    setFilters((current) => ({
      ...current,
      cityId: db.selectedCityId || current.cityId,
      neighborhoodId: db.selectedNeighborhoodId,
    }));
  }

  const selectedCity =
    db.cities.find((c) => c.id === filters.cityId) ?? db.cities.find((c) => c.id === db.selectedCityId) ?? db.cities[0];
  const defaultCityId = db.selectedCityId || selectedCity?.id || "";

  const clearAll = () =>
    setFilters((current) => ({
      ...defaultSearchFilters(defaultCityId, db.serverTime),
      cityId: current.cityId || defaultCityId,
    }));

  const openSheet = () => {
    setDraft(filters);
    setSheetOpen(true);
  };

  const applyDraft = () => {
    setFilters({ ...draft, amenities: [...draft.amenities] });
    setSheetOpen(false);
  };

  const filtered = useMemo(() => filterBusinesses(db, query, filters), [db, query, filters]);
  const draftCount = useMemo(() => filterBusinesses(db, query, draft).length, [db, query, draft]);
  const favorites = new Set(db.favoriteBusinessIds);

  const sortLabel =
    filters.sort === "topRated"
      ? t("filters.sortRating")
      : filters.sort === "mostReviewed"
        ? t("filters.sortReviews")
        : filters.sort === "cheapest"
          ? t("filters.sortCheapest")
          : t("filters.sortNearest");

  const availabilityChipLabel =
    filters.availability === "today"
      ? t("filters.availTodayChip")
      : t("filters.availDateChip", {
          date:
            formatJalaliDayMonth(
              getUpcomingDateKeys(db.serverTime, 7).find((d) => d.dateKey === filters.availabilityDate)?.iso ??
                db.serverTime,
            ) || "",
        });

  const priceChipLabel =
    filters.minPrice > 0 && filters.maxPrice > 0
      ? t("filters.priceRangeChip", { min: formatNumber(filters.minPrice), max: formatNumber(filters.maxPrice) })
      : filters.maxPrice > 0
        ? t("filters.priceMaxChip", { max: formatNumber(filters.maxPrice) })
        : t("filters.priceMinChip", { min: formatNumber(filters.minPrice) });

  const chips: { id: string; label: string; remove: () => void }[] = [];
  if (filters.categoryId !== "all") {
    const catName = db.categories.find((c) => c.id === filters.categoryId)?.name ?? "";
    if (catName) chips.push({ id: "cat", label: catName, remove: () => setFilters({ ...filters, categoryId: "all" }) });
  }
  if (filters.cityId !== defaultCityId) {
    chips.push({
      id: "city",
      label: selectedCity?.name ?? "",
      remove: () => setFilters({ ...filters, cityId: defaultCityId, neighborhoodId: null }),
    });
  }
  if (filters.neighborhoodId) {
    const nb = db.neighborhoods.find((n) => n.id === filters.neighborhoodId);
    if (nb)
      chips.push({
        id: "nb",
        label: nb.name,
        remove: () => setFilters({ ...filters, neighborhoodId: null }),
      });
  }
  if (filters.maxDistanceKm > 0) {
    chips.push({
      id: "km",
      label: t("filters.distanceMax", { value: formatKm(filters.maxDistanceKm) }),
      remove: () => setFilters({ ...filters, maxDistanceKm: 0 }),
    });
  }
  if (filters.minRating > 0) {
    chips.push({
      id: "rating",
      label: t("filters.ratingMin", { value: formatDecimal(filters.minRating) }),
      remove: () => setFilters({ ...filters, minRating: 0 }),
    });
  }
  if (filters.minPrice > 0 || filters.maxPrice > 0) {
    chips.push({
      id: "price",
      label: priceChipLabel,
      remove: () => setFilters({ ...filters, minPrice: 0, maxPrice: 0 }),
    });
  }
  if (filters.openNow) {
    chips.push({ id: "open", label: t("filters.openNowChip"), remove: () => setFilters({ ...filters, openNow: false }) });
  }
  if (filters.availability !== "any") {
    chips.push({
      id: "avail",
      label: availabilityChipLabel,
      remove: () => setFilters({ ...filters, availability: "any" }),
    });
  }
  if (filters.onlineOnly) {
    chips.push({
      id: "online",
      label: t("filters.onlineChip"),
      remove: () => setFilters({ ...filters, onlineOnly: false }),
    });
  }
  if (filters.deposit !== "all") {
    chips.push({
      id: "deposit",
      label: filters.deposit === "deposit" ? t("filters.depositRequired") : t("filters.depositNone"),
      remove: () => setFilters({ ...filters, deposit: "all" }),
    });
  }
  for (const a of filters.amenities) {
    chips.push({
      id: `am-${a}`,
      label: t(`business.amenities.${a}`),
      remove: () => setFilters({ ...filters, amenities: filters.amenities.filter((x) => x !== a) }),
    });
  }
  if (filters.sort !== "nearest") {
    chips.push({ id: "sort", label: sortLabel, remove: () => setFilters({ ...filters, sort: "nearest" }) });
  }

  return (
    <>
      <main className="flex flex-col gap-5 px-4 pb-nav">
        <PageHeader
          title={t("search.title")}
          trailing={
            <Chip
              onClick={onOpenCityPicker}
              icon={<IconMapPin className="icon-sm text-primary" aria-hidden="true" />}
            >
              {selectedCity?.name ?? ""}
            </Chip>
          }
        />

        <SearchField placeholder={t("search.placeholder")} value={query} onChange={setQuery} />

        <ul aria-label={t("home.categories")} className="grid grid-cols-5 gap-2">
          {db.categories.map((cat) => (
            <li key={cat.id}>
              <CategoryTile
                imageUrl={categoryImage(cat.icon)}
                label={cat.name}
                selected={filters.categoryId === cat.id}
                onClick={() => setFilters({ ...filters, categoryId: cat.id })}
              />
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap items-center gap-2">
          <Chip
            selected={filters.sort !== "nearest" || chips.length > 0}
            onClick={openSheet}
            icon={<IconAdjustmentsHorizontal className="icon-sm" aria-hidden="true" />}
            trailing={
              chips.length > 0 ? (
                <span className="text-small font-bold text-primary">{formatNumber(chips.length)}</span>
              ) : undefined
            }
          >
            {t("filters.button")}
          </Chip>
          {chips.map((c) => (
            <Chip
              key={c.id}
              onClick={c.remove}
              aria-label={t("filters.removeFilter", { name: c.label })}
              trailing={<IconX className="icon-sm text-text-muted" aria-hidden="true" />}
            >
              {c.label}
            </Chip>
          ))}
          {(chips.length > 0 || query.trim() !== "") && (
            <Button
              variant="soft"
              size="sm"
              onClick={() => {
                clearAll();
                setQuery("");
              }}
            >
              {t("filters.clearAll")}
            </Button>
          )}
        </div>

        <section className="flex flex-col gap-3">
          <p className="text-small text-text-muted">
            {t("filters.resultsCount", { count: formatNumber(filtered.length), city: selectedCity?.name ?? "" })}
          </p>

          <ListState
            isEmpty={filtered.length === 0}
            skeleton="grid"
            emptyIcon={IconSearch}
            emptyTitle={filters.categoryId !== "all" || chips.length > 0 || query ? t("filters.emptyTitle") : t("search.emptyTitle")}
            emptySubtitle={chips.length > 0 || query ? t("filters.emptySubtitle") : t("search.emptySubtitle")}
            emptyActionLabel={t("filters.clearAll")}
            onEmptyAction={() => {
              clearAll();
              setQuery("");
            }}
          >
            <ul className="grid grid-cols-2 gap-3">
              {filtered.map((item) => {
                const { rating } = getBusinessRatingAndCount(db, item);
                return (
                  <li key={item.id}>
                    <BusinessCard
                      name={item.name}
                      imageUrl={mediaUrl(item.coverUrl)}
                      rating={formatDecimal(rating)}
                      ratingLabel={t("common.ratingLabel", { rating: formatDecimal(rating) })}
                      distance={t("common.distance", { value: formatDecimal(item.distanceKm) })}
                      favorite={favorites.has(item.id)}
                      onToggleFavorite={() => onToggleFavorite(item.id)}
                      onOpen={() => onOpenBusiness(item.id)}
                    />
                  </li>
                );
              })}
            </ul>
          </ListState>
        </section>
      </main>

      <SearchFiltersSheet
        open={sheetOpen}
        draft={draft}
        resultCount={draftCount}
        onChange={setDraft}
        onClear={() => setDraft(defaultSearchFilters(defaultCityId, db.serverTime))}
        onApply={applyDraft}
        onClose={() => setSheetOpen(false)}
      />
    </>
  );
}

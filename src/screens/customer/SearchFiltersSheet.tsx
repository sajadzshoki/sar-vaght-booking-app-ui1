import type { AmenityKey } from "@/types/domain";
import { Button } from "@/components/base/Button";
import { Chip } from "@/components/base/Chip";
import { FormField } from "@/components/shared/FormField";
import { SelectField } from "@/components/shared/SelectField";
import { Sheet } from "@/components/shared/Sheet";
import { TextInput } from "@/components/shared/TextInput";
import { ToggleSwitch } from "@/components/shared/ToggleSwitch";
import { t, type MessageKey } from "@/i18n";
import { formatDecimal, formatDigits, formatJalaliDayMonth, formatNumber, getUpcomingDateKeys, toAsciiDigits } from "@/lib/format";
import { filterAmenityKeys, formatKm, type AvailabilityFilter, type DepositFilter, type SearchFilters, type SearchSort } from "@/services/discovery";
import { useDb } from "@/services/store";

interface SearchFiltersSheetProps {
  open: boolean;
  draft: SearchFilters;
  resultCount: number;
  onChange: (next: SearchFilters) => void;
  onClear: () => void;
  onApply: () => void;
  onClose: () => void;
}

const sortOptions: { id: SearchSort; key: MessageKey }[] = [
  { id: "nearest", key: "filters.sortNearest" },
  { id: "topRated", key: "filters.sortRating" },
  { id: "mostReviewed", key: "filters.sortReviews" },
  { id: "cheapest", key: "filters.sortCheapest" },
];

const distanceOptions = [0, 2, 3, 5];
const ratingOptions = [0, 4.5, 4.7, 4.8];

export function SearchFiltersSheet({ open, draft, resultCount, onChange, onClear, onApply, onClose }: SearchFiltersSheetProps) {
  const db = useDb();
  const cities = db.cities.filter((c) => c.active);
  const neighborhoods = db.neighborhoods.filter((n) => n.active && n.cityId === draft.cityId);
  const days = getUpcomingDateKeys(db.serverTime, 7);

  const patch = (partial: Partial<SearchFilters>) => onChange({ ...draft, ...partial });
  const toggleAmenity = (a: AmenityKey) => {
    const has = draft.amenities.includes(a);
    patch({ amenities: has ? draft.amenities.filter((x) => x !== a) : [...draft.amenities, a] });
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t("filters.title")}
      subtitle={t("filters.subtitle")}
      footer={
        <div className="flex items-center gap-2">
          <Button variant="cta" size="lg" className="flex-1" onClick={onApply}>
            {t("filters.apply", { count: formatNumber(resultCount) })}
          </Button>
          <Button variant="soft" size="lg" onClick={onClear}>
            {t("filters.clearAll")}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-6 pb-2">
        <section className="flex flex-col gap-2.5">
          <h3 className="text-section text-text">{t("filters.sort")}</h3>
          <div className="flex flex-wrap gap-2">
            {sortOptions.map((opt) => (
              <Chip key={opt.id} selected={draft.sort === opt.id} onClick={() => patch({ sort: opt.id })}>
                {t(opt.key)}
              </Chip>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-2.5">
          <h3 className="text-section text-text">{t("filters.category")}</h3>
          <div className="flex flex-wrap gap-2">
            {db.categories.map((cat) => (
              <Chip
                key={cat.id}
                selected={draft.categoryId === cat.id}
                onClick={() => patch({ categoryId: cat.id })}
              >
                {cat.name}
              </Chip>
            ))}
          </div>
        </section>

        <section className="grid grid-cols-2 gap-3">
          <FormField label={t("filters.city")}>
            <SelectField
              value={draft.cityId}
              aria-label={t("filters.city")}
              onChange={(e) => patch({ cityId: e.target.value, neighborhoodId: null })}
            >
              {cities.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.name}
                </option>
              ))}
            </SelectField>
          </FormField>
          <FormField label={t("filters.neighborhood")}>
            <SelectField
              value={draft.neighborhoodId ?? ""}
              aria-label={t("filters.neighborhood")}
              onChange={(e) => patch({ neighborhoodId: e.target.value || null })}
            >
              <option value="">{t("filters.allNeighborhoods")}</option>
              {neighborhoods.map((nb) => (
                <option key={nb.id} value={nb.id}>
                  {nb.name}
                </option>
              ))}
            </SelectField>
          </FormField>
        </section>

        <section className="flex flex-col gap-2.5">
          <h3 className="text-section text-text">{t("filters.distance")}</h3>
          <div className="flex flex-wrap gap-2">
            {distanceOptions.map((km) => (
              <Chip key={km} selected={draft.maxDistanceKm === km} onClick={() => patch({ maxDistanceKm: km })}>
                {km === 0 ? t("filters.distanceAny") : t("filters.distanceMax", { value: formatKm(km) })}
              </Chip>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-2.5">
          <h3 className="text-section text-text">{t("filters.rating")}</h3>
          <div className="flex flex-wrap gap-2">
            {ratingOptions.map((r) => (
              <Chip key={r} selected={draft.minRating === r} onClick={() => patch({ minRating: r })}>
                {r === 0 ? t("filters.ratingAny") : t("filters.ratingMin", { value: formatDecimal(r) })}
              </Chip>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-2.5">
          <h3 className="text-section text-text">{t("filters.price")}</h3>
          <div className="flex flex-wrap gap-2">
            <Chip
              selected={draft.minPrice === 0 && draft.maxPrice === 0}
              onClick={() => patch({ minPrice: 0, maxPrice: 0 })}
            >
              {t("filters.priceAny")}
            </Chip>
            <Chip
              selected={draft.minPrice === 0 && draft.maxPrice === 600000}
              onClick={() => patch({ minPrice: 0, maxPrice: 600000 })}
            >
              {t("filters.pricePreset1")}
            </Chip>
            <Chip
              selected={draft.minPrice === 600000 && draft.maxPrice === 1000000}
              onClick={() => patch({ minPrice: 600000, maxPrice: 1000000 })}
            >
              {t("filters.pricePreset2")}
            </Chip>
            <Chip
              selected={draft.minPrice === 1000000 && draft.maxPrice === 2000000}
              onClick={() => patch({ minPrice: 1000000, maxPrice: 2000000 })}
            >
              {t("filters.pricePreset3")}
            </Chip>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label={t("filters.priceMinLabel")}>
              <TextInput
                inputMode="numeric"
                aria-label={t("filters.priceMinLabel")}
                value={draft.minPrice ? formatDigits(String(draft.minPrice)) : ""}
                onChange={(e) => {
                  const raw = toAsciiDigits(e.target.value).replace(/\D/g, "").slice(0, 9);
                  patch({ minPrice: raw ? Number(raw) : 0 });
                }}
              />
            </FormField>
            <FormField label={t("filters.priceMaxLabel")}>
              <TextInput
                inputMode="numeric"
                aria-label={t("filters.priceMaxLabel")}
                value={draft.maxPrice ? formatDigits(String(draft.maxPrice)) : ""}
                onChange={(e) => {
                  const raw = toAsciiDigits(e.target.value).replace(/\D/g, "").slice(0, 9);
                  patch({ maxPrice: raw ? Number(raw) : 0 });
                }}
              />
            </FormField>
          </div>
        </section>

        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-surface px-3.5 py-2.5">
            <span className="text-body font-bold text-text">{t("filters.openNow")}</span>
            <ToggleSwitch
              checked={draft.openNow}
              onChange={(v) => patch({ openNow: v })}
              label={t("filters.openNow")}
            />
          </div>
          <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-surface px-3.5 py-2.5">
            <span className="text-body font-bold text-text">{t("filters.onlineBooking")}</span>
            <ToggleSwitch
              checked={draft.onlineOnly}
              onChange={(v) => patch({ onlineOnly: v })}
              label={t("filters.onlineBooking")}
            />
          </div>
        </section>

        <section className="flex flex-col gap-2.5">
          <h3 className="text-section text-text">{t("filters.availability")}</h3>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["any", t("filters.availAny")],
                ["today", t("filters.availToday")],
                ["date", t("filters.availDate")],
              ] as [AvailabilityFilter, string][]
            ).map(([id, label]) => (
              <Chip key={id} selected={draft.availability === id} onClick={() => patch({ availability: id })}>
                {label}
              </Chip>
            ))}
          </div>
          {draft.availability === "date" && (
            <div className="flex flex-wrap gap-2">
              {days.map((d, idx) => {
                const label = idx === 0 ? t("common.today") : idx === 1 ? t("common.tomorrow") : formatJalaliDayMonth(d.iso);
                return (
                  <Chip
                    key={d.dateKey}
                    selected={draft.availabilityDate === d.dateKey}
                    onClick={() => patch({ availabilityDate: d.dateKey })}
                  >
                    {label}
                  </Chip>
                );
              })}
            </div>
          )}
        </section>

        <section className="flex flex-col gap-2.5">
          <h3 className="text-section text-text">{t("filters.deposit")}</h3>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["all", t("filters.depositAll")],
                ["deposit", t("filters.depositRequired")],
                ["noDeposit", t("filters.depositNone")],
              ] as [DepositFilter, string][]
            ).map(([id, label]) => (
              <Chip key={id} selected={draft.deposit === id} onClick={() => patch({ deposit: id })}>
                {label}
              </Chip>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-2.5">
          <h3 className="text-section text-text">{t("filters.amenities")}</h3>
          <div className="flex flex-wrap gap-2">
            {filterAmenityKeys.map((a) => (
              <Chip key={a} selected={draft.amenities.includes(a)} onClick={() => toggleAmenity(a)}>
                {t(`business.amenities.${a}`)}
              </Chip>
            ))}
          </div>
        </section>
      </div>
    </Sheet>
  );
}

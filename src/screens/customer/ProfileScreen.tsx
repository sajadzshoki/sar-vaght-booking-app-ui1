import {
  IconBell,
  IconBuildingStore,
  IconCalendarEvent,
  IconCheck,
  IconChevronLeft,
  IconEdit,
  IconHeadset,
  IconHeart,
  IconInfoCircle,
  IconLock,
  IconLogout,
  IconMapPin,
  IconMoon,
  IconStar,
  IconSun,

} from "@tabler/icons-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { Photo } from "@/components/base/Photo";
import { Rating } from "@/components/base/Rating";
import { Logo } from "@/components/base/Logo";
import { Thumb } from "@/components/base/Thumb";
import { FormField } from "@/components/shared/FormField";
import { ListState } from "@/components/shared/ListState";
import { MapPinPicker } from "@/components/shared/MapPinPicker";
import { PageHeader } from "@/components/shared/PageHeader";
import { SelectField } from "@/components/shared/SelectField";
import { SettingsRow } from "@/components/shared/SettingsRow";
import { Sheet } from "@/components/shared/Sheet";
import { TextInput } from "@/components/shared/TextInput";
import { ToggleSwitch } from "@/components/shared/ToggleSwitch";
import { t } from "@/i18n";
import { formatDecimal, formatDigits, formatJalaliDayMonth, formatNumber } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import type { Theme } from "@/lib/useTheme";
import { authService, customerService } from "@/services/api";
import { getCurrentUser, pushToast, updateDb, useDb } from "@/services/store";
import { cn } from "@/utils/cn";

const avatarPresets = [
  "/media/customers/maryam.jpg",
  "/media/customers/ali.jpg",
  "/media/services/makeup.jpg",
  "/media/services/nails.jpg",
  "/media/services/hair.jpg",
];

type SheetKind =
  | "edit"
  | "reviews"
  | "address"
  | "password"
  | "notifications"
  | "theme"
  | "support"
  | "about"
  | null;

interface ProfileScreenProps {
  theme: Theme;
  onToggleTheme: () => void;
  onOpenBusinessPanel: () => void;
  onCreateBusiness: () => void;
  onLoggedOut: () => void;
  onOpenAppointments: () => void;
  onOpenFavorites: () => void;
  onOpenBusiness: (businessId: string) => void;
  onOpenNotifications: () => void;
}

export function ProfileScreen({
  theme,
  onToggleTheme,
  onOpenBusinessPanel,
  onCreateBusiness,
  onLoggedOut,
  onOpenAppointments,
  onOpenFavorites,
  onOpenBusiness,
  onOpenNotifications,
}: ProfileScreenProps) {
  const db = useDb();
  const user = getCurrentUser(db);
  const [sheet, setSheet] = useState<SheetKind>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const [name, setName] = useState(user?.name ?? "");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl ?? avatarPresets[0]);
  const [address, setAddress] = useState(user?.address ?? "");
  const [cityId, setCityId] = useState(user?.cityId ?? db.selectedCityId);
  const [neighborhoodId, setNeighborhoodId] = useState(user?.neighborhoodId ?? "");
  const [lat, setLat] = useState(user?.lat ?? 35.701);
  const [lng, setLng] = useState(user?.lng ?? 51.391);
  const [newPassword, setNewPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");

  if (!user) return null;

  const activeCities = db.cities.filter((c) => c.active);
  const cityNeighborhoods = db.neighborhoods.filter((n) => n.active && n.cityId === cityId);
  const userCity = db.cities.find((c) => c.id === user.cityId)?.name ?? activeCities[0]?.name ?? "";
  const userNeighborhood = user.neighborhoodId
    ? db.neighborhoods.find((n) => n.id === user.neighborhoodId)?.name ?? ""
    : "";
  const locationValue = [userCity, userNeighborhood].filter(Boolean).join(t("common.separator"));

  const myAppointments = db.appointments.filter((a) => a.customerId === user.id);
  const myReviews = db.reviews.filter((r) => r.customerId === user.id);
  const savedCount = db.favoriteBusinessIds.length;
  const ownsBusiness = db.businesses.some((b) => b.ownerId === user.id || b.id === user.businessId);

  const closeSheet = () => setSheet(null);

  const openEditSheet = () => {
    setName(user.name);
    setAvatarUrl(user.avatarUrl);
    setSheet("edit");
  };

  const openAddressSheet = () => {
    setAddress(user.address ?? "");
    setCityId(user.cityId || db.selectedCityId);
    setNeighborhoodId(user.neighborhoodId ?? "");
    setLat(user.lat ?? 35.701);
    setLng(user.lng ?? 51.391);
    setSheet("address");
  };

  const handleSaveProfile = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    customerService.updateProfile({
      name: name.trim(),
      avatarUrl,
      address: user.address ?? "",
      cityId: user.cityId || db.selectedCityId,
      neighborhoodId: user.neighborhoodId,
      lat: user.lat ?? 35.701,
      lng: user.lng ?? 51.391,
    });
    closeSheet();
  };

  const handleSaveAddress = (e: FormEvent) => {
    e.preventDefault();
    customerService.updateProfile({
      name: user.name,
      avatarUrl: user.avatarUrl,
      address,
      cityId,
      neighborhoodId: neighborhoodId || undefined,
      lat,
      lng,
    });
    closeSheet();
  };

  const handleSavePassword = (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.trim().length < 4) {
      setPasswordError(t("profile.passwordTooShort"));
      return;
    }
    customerService.setPassword(newPassword.trim());
    setNewPassword("");
    setPasswordError("");
    closeSheet();
  };

  const sheetTitle =
    sheet === "edit"
      ? t("profile.editProfile")
      : sheet === "reviews"
        ? t("profile.rowReviews")
        : sheet === "address"
          ? t("profile.rowAddress")
          : sheet === "password"
            ? t("profile.rowPassword")
            : sheet === "notifications"
              ? t("profile.rowNotifications")
              : sheet === "theme"
                ? t("profile.themeSheetTitle")
                : sheet === "support"
                  ? t("profile.rowSupport")
                  : t("profile.rowAbout");

  const faqs: [string, string][] = [
    [t("profile.supportFaq1Q"), t("profile.supportFaq1A")],
    [t("profile.supportFaq2Q"), t("profile.supportFaq2A")],
    [t("profile.supportFaq3Q"), t("profile.supportFaq3A")],
  ];

  return (
    <>
      <main className="flex flex-col gap-5 px-4 pb-nav">
        <PageHeader title={t("profile.title")} />

        {/* Header: avatar, name, phone, edit */}
        <Card className="flex items-center gap-3 p-4">
          <Photo src={mediaUrl(user.avatarUrl)} className="size-16 shrink-0 rounded-full border-2 border-primary" />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-title text-text">{user.name}</h2>
            <p className="text-small text-text-muted">{formatDigits(user.phone)}</p>
          </div>
          <Button
            variant="soft"
            size="sm"
            onClick={openEditSheet}
            iconStart={<IconEdit className="icon-sm" aria-hidden="true" />}
          >
            {t("common.edit")}
          </Button>
        </Card>

        <Card className="p-2">
          <h2 className="px-2 pb-1.5 pt-2 text-section text-text">{t("profile.sectionActivity")}</h2>
          <ul className="divide-y divide-border">
            <SettingsRow
              icon={IconCalendarEvent}
              label={t("profile.rowAppointments")}
              value={t("profile.countAppointments", { count: formatNumber(myAppointments.length) })}
              onClick={onOpenAppointments}
            />
            <SettingsRow
              icon={IconHeart}
              label={t("profile.rowSaved")}
              value={t("profile.countSaved", { count: formatNumber(savedCount) })}
              onClick={onOpenFavorites}
            />
            <SettingsRow
              icon={IconStar}
              label={t("profile.rowReviews")}
              value={t("profile.countReviews", { count: formatNumber(myReviews.length) })}
              onClick={() => setSheet("reviews")}
            />
          </ul>
        </Card>

        <Card className="p-2">
          <h2 className="px-2 pb-1.5 pt-2 text-section text-text">{t("profile.sectionAccount")}</h2>
          <ul className="divide-y divide-border">
            <SettingsRow
              icon={IconMapPin}
              label={t("profile.rowAddress")}
              value={locationValue}
              onClick={openAddressSheet}
            />
            <SettingsRow
              icon={IconLock}
              label={t("profile.rowPassword")}
              value={user.password ? t("common.active") : t("profile.passwordUnset")}
              onClick={() => {
                setNewPassword("");
                setPasswordError("");
                setSheet("password");
              }}
            />
            <SettingsRow
              icon={IconBell}
              label={t("profile.rowNotifications")}
              value={user.muteMessages ? t("common.inactive") : t("common.active")}
              onClick={() => setSheet("notifications")}
            />
          </ul>
        </Card>

        <Card className="p-2">
          <h2 className="px-2 pb-1.5 pt-2 text-section text-text">{t("profile.sectionApp")}</h2>
          <ul className="divide-y divide-border">
            <SettingsRow
              icon={theme === "dark" ? IconMoon : IconSun}
              label={t("profile.rowTheme")}
              value={t(theme === "dark" ? "profile.themeDark" : "profile.themeLight")}
              onClick={() => setSheet("theme")}
            />
            <SettingsRow
              icon={IconHeadset}
              label={t("profile.rowSupport")}
              value={t("profile.supportValue")}
              onClick={() => setSheet("support")}
            />
            <SettingsRow
              icon={IconInfoCircle}
              label={t("profile.rowAbout")}
              value={t("profile.shortVersion")}
              onClick={() => setSheet("about")}
            />
          </ul>
        </Card>

        <Card className="mt-2 flex flex-col gap-3 p-4">
          {ownsBusiness ? (
            <Button
              variant="primary"
              block
              spread
              onClick={onOpenBusinessPanel}
              iconStart={<IconBuildingStore className="icon-md" aria-hidden="true" />}
              iconEnd={<IconChevronLeft className="icon-md" aria-hidden="true" />}
            >
              {t("profile.openBusinessPanel")}
            </Button>
          ) : (
            <Button
              variant="soft"
              block
              spread
              onClick={onCreateBusiness}
              iconStart={<IconBuildingStore className="icon-md" aria-hidden="true" />}
              iconEnd={<IconChevronLeft className="icon-md" aria-hidden="true" />}
            >
              {t("profile.createBusiness")}
            </Button>
          )}
        </Card>

        <button
          type="button"
          onClick={() => {
            authService.logout();
            onLoggedOut();
          }}
          className="pressable flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border border-border bg-surface text-body font-bold text-danger shadow-card"
        >
          <IconLogout className="icon-md" aria-hidden="true" />
          {t("profile.logout")}
        </button>
      </main>

      <Sheet open={sheet !== null} onClose={closeSheet} title={sheetTitle}>
        {sheet === "edit" && (
          <form onSubmit={handleSaveProfile} className="flex flex-col gap-4">
            <FormField label={t("profile.avatarLabel")}>
              <div className="flex flex-wrap gap-2">
                {avatarPresets.map((src) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setAvatarUrl(src)}
                    className={cn("pressable rounded-full p-0.5", avatarUrl === src && "ring-2 ring-primary")}
                  >
                    <Thumb src={mediaUrl(src)} size="sm" />
                  </button>
                ))}
              </div>
            </FormField>
            <FormField label={t("profile.nameLabel")}>
              <TextInput value={name} onChange={(e) => setName(e.target.value)} />
            </FormField>
            <Button type="submit" variant="cta" block>
              {t("common.save")}
            </Button>
          </form>
        )}

        {sheet === "reviews" && (
          <ListState
            isEmpty={myReviews.length === 0}
            skeleton="cards"
            emptyIcon={IconStar}
            emptyTitle={t("profile.emptyReviewsTitle")}
            emptySubtitle={t("profile.emptyReviewsSubtitle")}
          >
            <ul className="flex flex-col gap-2">
              {myReviews.map((rev) => {
                const biz = db.businesses.find((b) => b.id === rev.businessId);
                return (
                  <li key={rev.id}>
                    <button
                      type="button"
                      onClick={() => {
                        closeSheet();
                        if (biz) onOpenBusiness(rev.businessId);
                      }}
                      className="pressable block w-full text-start"
                    >
                      <Card className="flex flex-col gap-1.5 p-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-body font-bold text-text">{biz?.name ?? ""}</span>
                          <Rating>{formatDecimal(rev.rating)}</Rating>
                        </div>
                        <p className="text-small text-text-muted">{rev.comment}</p>
                        <span className="text-small text-text-muted">{formatJalaliDayMonth(rev.createdAt)}</span>
                      </Card>
                    </button>
                  </li>
                );
              })}
            </ul>
          </ListState>
        )}

        {sheet === "address" && (
          <form onSubmit={handleSaveAddress} className="flex flex-col gap-3.5">
            <div className="grid grid-cols-2 gap-2">
              <FormField label={t("cityPicker.cityLabel")}>
                <SelectField
                  value={cityId}
                  onChange={(e) => {
                    setCityId(e.target.value);
                    setNeighborhoodId("");
                  }}
                >
                  {activeCities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </SelectField>
              </FormField>
              <FormField label={t("cityPicker.neighborhoodLabel")}>
                <SelectField value={neighborhoodId} onChange={(e) => setNeighborhoodId(e.target.value)}>
                  <option value="">{t("common.all")}</option>
                  {cityNeighborhoods.map((nb) => (
                    <option key={nb.id} value={nb.id}>
                      {nb.name}
                    </option>
                  ))}
                </SelectField>
              </FormField>
            </div>
            <FormField label={t("profile.addressLabel")}>
              <TextInput
                placeholder={t("profile.addressPlaceholder")}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </FormField>
            <MapPinPicker
              lat={lat}
              lng={lng}
              label={t("profile.mapHint")}
              onChange={(nextLat, nextLng) => {
                setLat(nextLat);
                setLng(nextLng);
              }}
            />
            <Button type="submit" variant="primary" block>
              {t("common.save")}
            </Button>
          </form>
        )}

        {sheet === "password" && (
          <form onSubmit={handleSavePassword} className="flex flex-col gap-3">
            <p className="text-small text-text-muted">
              {t(user.password ? "profile.passwordSetHint" : "profile.passwordUnsetHint")}
            </p>
            <FormField label={t("profile.newPasswordLabel")} error={passwordError || undefined}>
              <TextInput
                type="password"
                placeholder={t("profile.newPasswordPlaceholder")}
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  setPasswordError("");
                }}
              />
            </FormField>
            <Button type="submit" variant="primary" block>
              {t("profile.savePassword")}
            </Button>
          </form>
        )}

        {sheet === "notifications" && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-surface px-4 py-3">
              <div className="flex-1">
                <p className="text-body font-bold text-text">{t("profile.notifToggleLabel")}</p>
                <p className="text-small text-text-muted">
                  {t(user.muteMessages ? "profile.notifDisabledText" : "profile.notifEnabledText")}
                </p>
              </div>
              <ToggleSwitch
                checked={!user.muteMessages}
                onChange={(next) =>
                  updateDb((current) => ({
                    ...current,
                    users: current.users.map((u) =>
                      u.id === user.id ? { ...u, muteMessages: !next } : u,
                    ),
                  }))
                }
                label={t("profile.notifToggleLabel")}
              />
            </div>
            <p className="text-small text-text-muted">{t("profile.notifSheetDesc")}</p>
            <Button
              variant="primary"
              block
              onClick={() => {
                closeSheet();
                onOpenNotifications();
              }}
            >
              {t("profile.notifViewAll")}
            </Button>
          </div>
        )}

        {sheet === "theme" && (
          <div className="flex flex-col gap-2">
            {(["light", "dark"] as const).map((mode) => {
              const active = theme === mode;
              const ModeIcon = mode === "dark" ? IconMoon : IconSun;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    if (theme !== mode) onToggleTheme();
                    closeSheet();
                  }}
                  className={cn(
                    "pressable flex min-h-14 w-full items-center gap-3 rounded-md border p-3.5 text-start",
                    active ? "border-primary bg-surface-2" : "border-border bg-surface",
                  )}
                >
                  <span className="flex size-10 items-center justify-center rounded-full bg-surface-2 text-primary">
                    <ModeIcon className="icon-md" aria-hidden="true" />
                  </span>
                  <span className="flex-1">
                    <span className="block text-body font-bold text-text">
                      {t(mode === "dark" ? "profile.themeDark" : "profile.themeLight")}
                    </span>
                    <span className="block text-small text-text-muted">
                      {t(mode === "dark" ? "profile.themeDarkHint" : "profile.themeLightHint")}
                    </span>
                  </span>
                  {active && <IconCheck className="icon-md text-primary" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        )}

        {sheet === "support" && (
          <div className="flex flex-col gap-4">
            <Card className="flex flex-col gap-2 p-4">
              <div className="flex items-center justify-between text-small">
                <span className="text-text-muted">{t("profile.supportHoursLabel")}</span>
                <span className="font-bold text-text">{t("profile.supportHoursValue")}</span>
              </div>
              <div className="flex items-center justify-between text-small">
                <span className="text-text-muted">{t("profile.supportPhoneLabel")}</span>
                <span className="font-bold text-text">{t("profile.supportPhoneNumber")}</span>
              </div>
            </Card>
            <Button
              variant="primary"
              block
              iconStart={<IconHeadset className="icon-md" aria-hidden="true" />}
              onClick={() => {
                const phoneText = t("profile.supportPhoneNumber");
                navigator.clipboard?.writeText(phoneText).catch(() => {});
                pushToast({ title: t("profile.supportCopied"), tone: "success" });
              }}
            >
              {t("profile.supportCopy")}
            </Button>
            <div className="flex flex-col gap-2">
              <h3 className="text-section text-text">{t("profile.supportFaqTitle")}</h3>
              {faqs.map(([q, a], idx) => (
                <div key={q} className="overflow-hidden rounded-md border border-border bg-surface">
                  <button
                    type="button"
                    aria-expanded={openFaq === idx}
                    onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                    className="flex min-h-12 w-full items-center justify-between gap-2 px-3.5 py-2 text-start text-small font-bold text-text"
                  >
                    <span>{q}</span>
                    <IconChevronLeft
                      className={cn("icon-sm text-text-muted transition-motion", openFaq === idx && "-rotate-90")}
                      aria-hidden="true"
                    />
                  </button>
                  {openFaq === idx && (
                    <p className="px-3.5 pb-3 text-small text-text-muted">{a}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {sheet === "about" && (
          <div className="flex flex-col items-center gap-4 text-center">
            <Logo />
            <span className="rounded-full bg-surface-2 px-3 py-1 text-small text-text-muted">
              {t("profile.aboutVersion")}
            </span>
            <p className="text-pretty text-body text-text-muted">{t("profile.aboutBody")}</p>
            <ul className="w-full divide-y divide-border rounded-md border border-border bg-surface text-start">
              {([t("profile.aboutPoint1"), t("profile.aboutPoint2"), t("profile.aboutPoint3")] as string[]).map(
                (point) => (
                  <li key={point} className="flex items-center gap-2.5 px-4 py-3 text-small text-text">
                    <IconCheck className="icon-sm text-primary" aria-hidden="true" />
                    <span>{point}</span>
                  </li>
                ),
              )}
            </ul>
          </div>
        )}
      </Sheet>
    </>
  );
}


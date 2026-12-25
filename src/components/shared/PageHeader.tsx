import { IconArrowRight } from "@tabler/icons-react";
import { useEffect, useState, type ReactNode } from "react";
import { IconButton } from "@/components/base/IconButton";
import { t } from "@/i18n";
import { cn } from "@/utils/cn";

interface PageHeaderProps {
  title?: string;
  subtitle?: string;
  onBack?: () => void;
  /** Extra control at the start side (e.g. notifications bell on Home). */
  leading?: ReactNode;
  /** Optional centered content (e.g. the brand Logo). */
  center?: ReactNode;
  trailing?: ReactNode | ((scrolled: boolean) => ReactNode);
  /** `cover` floats over a cover photo with scrim buttons until scrolled; `default` sticks to the page. */
  variant?: "default" | "cover";
  className?: string;
}

/**
 * Shared page header across customer, business and auth screens.
 * Transparent at the very top and turns into translucent blurred glass on scroll (220ms motion token).
 */
export function PageHeader({
  title,
  subtitle,
  onBack,
  leading,
  center,
  trailing,
  variant = "default",
  className,
}: PageHeaderProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setScrolled(window.scrollY > (variant === "cover" ? 20 : 8));
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [variant]);

  const trailingContent = typeof trailing === "function" ? trailing(scrolled) : trailing;
  const glassClass = cn(
    "pointer-events-none absolute inset-x-0 top-0 bg-glass backdrop-blur-glass transition-motion",
    variant === "default" ? "bottom-0 -mb-5 border-b" : "bottom-0 border-b",
    "shadow-float",
    scrolled ? "opacity-100" : "opacity-0",
  );

  if (variant === "cover") {
    return (
      <header className={cn("vt-header enter enter-0 fixed inset-x-0 top-0 z-30 mx-auto w-full max-w-app", className)}>
        <div aria-hidden="true" className={glassClass} />
        <div className="relative px-4 pb-2.5 pt-safe">
          <div className="relative flex items-center justify-between">
            <IconButton variant="scrim" onSurface={scrolled} label={t("common.back")} onClick={onBack} className="-ms-2.5">
              <IconArrowRight className="icon-lg" aria-hidden="true" />
            </IconButton>
            {title && (
              <p
                aria-hidden={!scrolled}
                className="pointer-events-none absolute inset-x-28 inset-y-0 flex items-center justify-center"
              >
                <span
                  className={cn("truncate text-section text-text transition-motion", !scrolled && "translate-y-1 opacity-0")}
                >
                  {title}
                </span>
              </p>
            )}
            <div className="flex gap-2">{trailingContent}</div>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className={cn("sticky top-0 z-30 -mx-4 px-4 pb-2.5 pt-safe", className)}>
      <div aria-hidden="true" className={glassClass} />
      {center ? (
        <div className="relative flex min-h-11 items-center justify-between">
          <div className="flex flex-1 items-center gap-1">
            {onBack && (
              <IconButton label={t("common.back")} onClick={onBack} className="-ms-2.5">
                <IconArrowRight className="icon-lg" aria-hidden="true" />
              </IconButton>
            )}
            {leading}
          </div>
          <div className="shrink-0">{center}</div>
          <div className="flex flex-1 items-center justify-end">{trailingContent}</div>
        </div>
      ) : (
        <div className="relative flex min-h-11 items-center gap-2">
          {onBack && (
            <IconButton label={t("common.back")} onClick={onBack} className="-ms-2.5">
              <IconArrowRight className="icon-lg" aria-hidden="true" />
            </IconButton>
          )}
          {leading}
          <div className="min-w-0 flex-1">
            {title && <h1 className="truncate text-title text-text">{title}</h1>}
            {subtitle && <p className="truncate text-small text-text-muted">{subtitle}</p>}
          </div>
          {trailingContent && <div className="flex shrink-0 items-center gap-1">{trailingContent}</div>}
        </div>
      )}
    </header>
  );
}

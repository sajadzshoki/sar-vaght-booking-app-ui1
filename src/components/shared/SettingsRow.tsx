import { IconChevronLeft, type Icon } from "@tabler/icons-react";

interface SettingsRowProps {
  icon: Icon;
  label: string;
  value?: string;
  onClick: () => void;
}

/** Profile/settings row inside a sectioned card: icon, label, short value and chevron. */
export function SettingsRow({ icon: RowIcon, label, value, onClick }: SettingsRowProps) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="pressable flex min-h-14 w-full items-center gap-3 rounded-sm px-2 py-2 text-start"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-surface-2 text-primary">
          <RowIcon className="icon-md" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1 text-body font-bold text-text">{label}</span>
        {value && <span className="shrink-0 text-small text-text-muted">{value}</span>}
        <IconChevronLeft className="icon-md shrink-0 text-text-muted" aria-hidden="true" />
      </button>
    </li>
  );
}

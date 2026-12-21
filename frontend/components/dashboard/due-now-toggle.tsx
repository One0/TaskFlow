import { useEffect, useRef, useState } from "react";

type Props = {
  active: boolean;
  disabled: boolean;
  onChange: (next: boolean) => void;
};

export function DueNowToggle({ active, disabled, onChange }: Props) {
  const button = useRef<HTMLButtonElement>(null);
  const [shortcut, setShortcut] = useState(true);
  useEffect(() => {
    if (disabled || !shortcut) return;
    function handleKey(event: KeyboardEvent) {
      if (
        event.key.toLowerCase() !== "f" ||
        event.repeat ||
        event.isComposing ||
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey
      )
        return;
      if (
        event.target instanceof Element &&
        event.target.closest(
          'input, textarea, select, [contenteditable], [role="textbox"], [role="combobox"], [role="dialog"], dialog',
        )
      )
        return;
      event.preventDefault();
      button.current?.click();
      button.current?.focus();
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [disabled, shortcut]);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        ref={button}
        type="button"
        aria-pressed={active}
        aria-keyshortcuts={shortcut ? "F" : undefined}
        disabled={disabled}
        title="Open tasks due today or earlier"
        onClick={() => onChange(!active)}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-700 bg-[#121821] px-3 text-sm font-medium text-slate-200 hover:border-teal-300 aria-pressed:border-teal-300/60 aria-pressed:bg-teal-300/10 aria-pressed:text-teal-200"
      >
        <svg
          className="size-4"
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="5" />
          <circle cx="12" cy="12" r="1" />
        </svg>
        Due Now
        {shortcut && (
          <kbd
            aria-hidden="true"
            className="hidden rounded border border-current/30 px-1.5 text-xs sm:inline"
          >
            F
          </kbd>
        )}
      </button>
      {active && (
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-xs text-slate-300">
          <input
            className="size-4 accent-teal-300"
            type="checkbox"
            checked={shortcut}
            onChange={(e) => setShortcut(e.target.checked)}
          />
          F shortcut
        </label>
      )}
    </div>
  );
}

/** An on/off toggle; the label beside it is the caller's. */
export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full outline-none transition-[background-color,box-shadow] duration-300 focus-visible:ring-4 focus-visible:ring-accent/20 disabled:cursor-default disabled:opacity-50 ${
        checked
          ? 'bg-linear-to-r from-accent to-violet-500 shadow-[0_0_18px_-4px_rgb(47_107_255/0.7)]'
          : 'bg-zinc-200 dark:bg-white/10'
      }`}
    >
      <span
        className={`size-5 rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/0.25)] transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
          checked ? 'translate-x-5.5' : 'translate-x-0.5'
        }`}
      />
    </button>
  );
}

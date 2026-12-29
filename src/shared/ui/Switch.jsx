/** An on/off switch. `large` is the app's main power switch. Its tap area is 44 px tall, taller than it looks. */
export function Switch({ label, checked, onChange, large = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative shrink-0 cursor-pointer rounded-full transition-colors duration-200 before:absolute before:inset-x-0 before:top-1/2 before:h-11 before:-translate-y-1/2 ${large ? 'h-7 w-12' : 'h-6 w-11'} ${checked ? 'bg-accent-strong' : 'bg-hover'}`}
    >
      <span
        className={`pointer-events-none absolute top-0.5 left-0.5 rounded-full bg-white shadow transition-transform duration-200 ease-[var(--ease-soft)] ${large ? 'size-6' : 'size-5'} ${checked ? 'translate-x-5' : ''}`}
      />
    </button>
  );
}

// Cards, sections and tabs: how the app's parts are framed.
import { useRef } from 'react';
import { Icon } from './Icon.jsx';

/** A titled card that groups settings. */
export function Section({ title, children }) {
  return (
    <section className="rounded-card border border-line bg-surface px-4 py-2">
      <h2 className="pt-2 text-caption font-semibold tracking-wide text-faint uppercase">{title}</h2>
      <div className="divide-y divide-line">{children}</div>
    </section>
  );
}

/** A card with a header row (title, count, action) over a list. */
export function ListCard({ title, count, action, children }) {
  return (
    <section className="animate-enter overflow-hidden rounded-card border border-line bg-surface">
      <div className="flex h-12 items-center justify-between border-b border-line pr-2 pl-4">
        <h2 className="flex items-center gap-2 font-semibold">
          {title}
          <span className="rounded-full bg-raised px-2 text-caption text-muted tabular-nums">{count}</span>
        </h2>
        {action}
      </div>
      <ul className="divide-y divide-line">{children}</ul>
    </section>
  );
}

/** A dashed card that says what to do next. */
export function EmptyCard({ icon, title, children }) {
  return (
    <div className="animate-enter rounded-card border border-dashed border-line-strong bg-surface/60 px-5 py-8 text-center">
      <div className="mx-auto mb-3 grid size-12 place-items-center rounded-full bg-raised text-accent">
        <Icon name={icon} className="size-5" />
      </div>
      <div className="text-base font-semibold">{title}</div>
      <p className="mx-auto mt-1 max-w-80 text-muted">{children}</p>
    </div>
  );
}

/** Tabs with arrow-key movement; `id` names each tab's panel `panel-<id>`. */
export function Tabs({ items, value, onChange, label }) {
  const refs = useRef({});
  const move = (from, step) => {
    const i = (items.findIndex((x) => x.id === from) + step + items.length) % items.length;
    onChange(items[i].id);
    refs.current[items[i].id]?.focus();
  };
  return (
    <div role="tablist" aria-label={label} className="flex gap-1 rounded-full border border-line bg-surface p-1">
      {items.map((item) => (
        <button
          key={item.id}
          ref={(el) => (refs.current[item.id] = el)}
          type="button"
          role="tab"
          id={`tab-${item.id}`}
          aria-controls={`panel-${item.id}`}
          aria-selected={value === item.id}
          tabIndex={value === item.id ? 0 : -1}
          onClick={() => onChange(item.id)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') move(item.id, 1);
            if (e.key === 'ArrowLeft') move(item.id, -1);
          }}
          className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full py-2 font-medium pointer-coarse:min-h-11 text-muted transition-colors duration-150 hover:text-ink aria-selected:bg-raised aria-selected:text-ink aria-selected:shadow"
        >
          {/* Phones have room for the words alone. */}
          <span className="hidden min-[26rem]:contents">
            <Icon name={item.icon} />
          </span>
          {item.label}
        </button>
      ))}
    </div>
  );
}

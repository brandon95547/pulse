// Labeled setting rows: a switch, a slider, and a list of words.
import { useId, useState } from 'react';
import { Icon } from './Icon.jsx';
import { Switch } from './Switch.jsx';

function Label({ htmlFor, title, hint }) {
  return (
    <div className="min-w-0">
      <label htmlFor={htmlFor} className="block font-medium">
        {title}
      </label>
      {hint && <p className="text-caption text-faint">{hint}</p>}
    </div>
  );
}

export function ToggleRow({ label, hint, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        <div className="font-medium">{label}</div>
        {hint && <p className="text-caption text-faint">{hint}</p>}
      </div>
      <Switch label={label} checked={checked} onChange={onChange} />
    </div>
  );
}

/** Shows its value while dragging and saves when let go. */
export function SliderRow({ label, value, min, max, step, format = String, onChange }) {
  const id = useId();
  const [draft, setDraft] = useState(null);
  const shown = draft ?? value;
  const commit = () => {
    if (draft !== null) onChange(draft);
    setDraft(null);
  };
  return (
    <div className="py-2.5">
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <Label htmlFor={id} title={label} />
        <output htmlFor={id} className="text-muted tabular-nums">
          {format(shown)}
        </output>
      </div>
      <input
        id={id}
        type="range"
        className="range block h-6 w-full cursor-pointer pointer-coarse:-my-1.5 pointer-coarse:h-11"
        min={min}
        max={max}
        step={step}
        value={shown}
        onChange={(e) => setDraft(Number(e.target.value))}
        onPointerUp={commit}
        onKeyUp={commit}
        onBlur={commit}
      />
    </div>
  );
}

/** Words added with Enter and removed with their ×. */
export function ChipList({ label, hint, placeholder, values, onChange }) {
  const id = useId();
  const [text, setText] = useState('');
  const add = () => {
    const word = text.trim();
    setText('');
    if (word && !values.some((v) => v.toLowerCase() === word.toLowerCase())) onChange([...values, word]);
  };
  return (
    <div className="space-y-2 py-3">
      <Label htmlFor={id} title={label} hint={hint} />
      <input
        id={id}
        type="text"
        value={text}
        maxLength={60}
        autoComplete="off"
        placeholder={placeholder}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          add();
        }}
        className="h-10 w-full rounded-xl border border-line bg-canvas px-3 text-ink placeholder:text-faint focus:border-accent focus:outline-none"
      />
      {values.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label={label}>
          {values.map((word) => (
            <li
              key={word}
              className="inline-flex items-center gap-1 rounded-full border border-line bg-raised py-1 pr-1 pl-3 text-caption"
            >
              {word}
              <button
                type="button"
                aria-label={`Remove ${word}`}
                onClick={() => onChange(values.filter((v) => v !== word))}
                className="grid size-6 cursor-pointer place-items-center rounded-full text-faint hover:bg-hover hover:text-ink"
              >
                <Icon name="x" className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function SelectRow({ label, value, onChange, children }) {
  const id = useId();
  return (
    <div className="space-y-2 py-3">
      <Label htmlFor={id} title={label} />
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 w-full cursor-pointer rounded-xl border border-line bg-canvas px-3 text-ink focus:border-accent focus:outline-none"
      >
        {children}
      </select>
    </div>
  );
}

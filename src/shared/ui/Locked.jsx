import { Button } from './Button.jsx';

/** Controls that stay in view but can't be used yet, with a note and the way to unlock them. */
export function Locked({ locked, note, action, onAction, children }) {
  if (!locked) return children;
  return (
    <div>
      <fieldset disabled className="divide-y divide-line disabled:opacity-50">
        {children}
      </fieldset>
      <div className="flex items-center justify-between gap-3 py-3">
        <p className="text-caption text-muted">{note}</p>
        <Button size="sm" label={action} onClick={onAction} />
      </div>
    </div>
  );
}

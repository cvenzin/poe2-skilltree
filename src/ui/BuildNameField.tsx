import { useId } from 'react';

interface Props {
  value: string;
  onChange: (name: string) => void;
  autoFocus?: boolean;
}

/** Both the library and file export reject empty or whitespace-only names. */
export default function BuildNameField({ value, onChange, autoFocus }: Readonly<Props>) {
  const id = useId();
  const empty = !value.trim();
  return (
    <div className="build-name-field">
      <label htmlFor={id}>Build name</label>
      <input id={id} className="ui-field" autoFocus={autoFocus} required maxLength={100}
        value={value} onChange={(event) => onChange(event.target.value)}
        aria-invalid={empty} aria-describedby={empty ? id + '-error' : undefined} />
      {empty && <span id={id + '-error'} role="status">Enter a build name.</span>}
    </div>
  );
}

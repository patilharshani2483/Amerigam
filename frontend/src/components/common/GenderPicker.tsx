import { cx } from '../../utils/format';

export type GenderChoice = 'female' | 'male' | 'unspecified';

const OPTIONS: { value: GenderChoice; label: string }[] = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'unspecified', label: 'Prefer not to say' },
];

/**
 * Gender, chosen by the person themselves. It only picks the default avatar
 * (an uploaded photo always wins); it is never guessed from a name or email.
 */
export function GenderPicker({ value, onChange, error, compact }: { value: GenderChoice | null; onChange: (v: GenderChoice) => void; error?: string; compact?: boolean }) {
  return (
    <fieldset className={cx('gender-pick', compact && 'gender-pick--compact')}>
      <legend className="gender-pick__legend">Gender</legend>
      <div className="gender-pick__opts" role="radiogroup">
        {OPTIONS.map((o) => (
          <label key={o.value} className={cx('gender-pick__opt', value === o.value && 'is-on')}>
            <input type="radio" name="gender" value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
            {o.label}
          </label>
        ))}
      </div>
      {error && <p className="field__error">{error}</p>}
    </fieldset>
  );
}

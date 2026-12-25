'use client';

import { useId, useState } from 'react';
import styles from './field.module.css';

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  hint?: string;
  maxLength?: number;
  name?: string;
  autoComplete?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  required?: boolean;
  autoFocus?: boolean;
  /** Marks the label "(optional)". */
  optional?: boolean;
  /** Shown in red under the input; also sets aria-invalid. */
  error?: string | null;
  /** For type="password": adds a Show / Hide toggle. */
  revealable?: boolean;
  onBlur?: () => void;
};

export function Field({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  hint,
  maxLength,
  name,
  autoComplete,
  inputMode,
  required,
  autoFocus,
  optional,
  error,
  revealable,
  onBlur,
}: Props) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const isPassword = type === 'password';
  const inputType = isPassword && revealable && shown ? 'text' : type;
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className={styles.wrap}>
      <label className={styles.label} htmlFor={id}>
        {label}
        {optional ? <span className={styles.optional}> (optional)</span> : null}
      </label>
      <div className={styles.inputWrap}>
        <input
          id={id}
          className={[styles.input, isPassword && revealable ? styles.inputWithToggle : '', error ? styles.inputError : '']
            .filter(Boolean)
            .join(' ')}
          type={inputType}
          name={name}
          value={value}
          placeholder={placeholder}
          maxLength={maxLength}
          autoComplete={autoComplete}
          inputMode={inputMode}
          required={required}
          autoFocus={autoFocus}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
        />
        {isPassword && revealable ? (
          <button
            type="button"
            className={styles.toggle}
            onClick={() => setShown((v) => !v)}
            aria-label={shown ? 'Hide password' : 'Show password'}
            aria-pressed={shown}
          >
            {shown ? 'Hide' : 'Show'}
          </button>
        ) : null}
      </div>
      {error ? (
        <span id={`${id}-error`} className={styles.error} role="alert">
          {error}
        </span>
      ) : hint ? (
        <span id={`${id}-hint`} className={styles.hint}>
          {hint}
        </span>
      ) : null}
    </div>
  );
}

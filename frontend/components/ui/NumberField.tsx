function parseCount(raw: string) {
  const digits = raw.replace(/\D/g, "");
  return digits === "" ? null : Number(digits);
}

export function inRange(value: number | null, min: number, max: number) {
  return value !== null && value >= min && value <= max;
}

export function FieldError({ id, message }: { id: string; message: string }) {
  return (
    <p id={id} className="mt-2 text-base font-medium text-danger-text">
      {message}
    </p>
  );
}

export function NumberField({
  id,
  label,
  value,
  onChange,
  suffix,
  error,
  hint,
}: {
  id: string;
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  suffix: string;
  error?: string;
  hint?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-base font-semibold text-foreground">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="-mt-1 mb-2 text-base text-muted">
          {hint}
        </p>
      )}
      <div className="relative">
        <input
          id={id}
          type="text"
          inputMode="numeric"
          value={value ?? ""}
          onChange={(e) => onChange(parseCount(e.target.value))}
          aria-invalid={Boolean(error)}
          aria-describedby={[hint ? `${id}-hint` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ") || undefined}
          className={`field-input pl-4 pr-20 ${error ? "border-danger-text" : ""}`}
        />
        <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-base text-muted">{suffix}</span>
      </div>
      {error && <FieldError id={`${id}-error`} message={error} />}
    </div>
  );
}

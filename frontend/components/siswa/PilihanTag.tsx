"use client";

import { useState, type KeyboardEvent } from "react";
import { CheckIcon } from "lucide-react";
import { MAX_PILIHAN_LENGTH, cleanPilihan, samePilihan } from "@/lib/kelas/profil";

interface PilihanTagProps {
  id: string;
  labelledBy: string;
  options: readonly string[];
  value: string[];
  max: number;
  onChange: (value: string[]) => void;
  customLabel: string;
}

export function PilihanTag({ id, labelledBy, options, value, max, onChange, customLabel }: PilihanTagProps) {
  const [draft, setDraft] = useState("");
  const full = value.length >= max;
  const custom = value.filter((item) => !options.some((option) => samePilihan(option, item)));
  const items = [...options, ...custom];

  const toggle = (item: string) => {
    const selected = value.find((current) => samePilihan(current, item));
    if (selected) onChange(value.filter((current) => current !== selected));
    else if (!full) onChange([...value, item]);
  };

  const addCustom = () => {
    const cleaned = cleanPilihan(draft);
    if (!cleaned || full) return;
    const existing = options.find((option) => samePilihan(option, cleaned));
    if (!value.some((current) => samePilihan(current, cleaned))) onChange([...value, existing ?? cleaned]);
    setDraft("");
  };

  const onDraftKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    addCustom();
  };

  return (
    <div>
      <ul role="group" aria-labelledby={labelledBy} className="flex flex-wrap gap-2">
        {items.map((item) => {
          const selected = value.some((current) => samePilihan(current, item));
          return (
            <li key={item}>
              <button
                type="button"
                aria-pressed={selected}
                disabled={!selected && full}
                onClick={() => toggle(item)}
                className={`focus-ring inline-flex min-h-11 items-center gap-2 rounded-md border px-4 text-base transition-colors disabled:cursor-not-allowed disabled:bg-soft disabled:text-muted ${
                  selected
                    ? "border-primary-strong bg-primary-tint font-semibold text-primary-strong"
                    : "border-field-line bg-card text-foreground hover:border-primary"
                }`}
              >
                {selected && <CheckIcon className="h-4 w-4" aria-hidden="true" />}
                {item}
              </button>
            </li>
          );
        })}
      </ul>
      <p aria-live="polite" className="mt-3 text-sm text-muted">
        {value.length} dari {max} dipilih
      </p>

      <label htmlFor={`${id}-lain`} className="mt-5 block text-base font-semibold text-foreground">
        {customLabel}
      </label>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <input
          id={`${id}-lain`}
          type="text"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onDraftKey}
          maxLength={MAX_PILIHAN_LENGTH}
          disabled={full}
          autoComplete="off"
          className="field-input px-4 sm:max-w-xs"
        />
        <button type="button" onClick={addCustom} disabled={full || !draft.trim()} className="btn-outline w-full sm:w-auto">
          Tambah
        </button>
      </div>
    </div>
  );
}

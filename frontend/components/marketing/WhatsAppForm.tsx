"use client";

import { useState, type FormEvent } from "react";
import { whatsappUrl } from "@/lib/contact";
import { ButtonArrow, buttonClass } from "./ui";

export interface FormField {
  name: string;
  label: string;
  placeholder?: string;
  autoComplete?: string;
  options?: string[];
  multiline?: boolean;
  optional?: boolean;
}

interface WhatsAppFormProps {
  id: string;
  intro: string;
  fields: FormField[];
  submitLabel: string;
}

export function WhatsAppForm({ id, intro, fields, submitLabel }: WhatsAppFormProps) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sentUrl, setSentUrl] = useState<string | null>(null);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const answers = fields.map((field) => ({ field, value: String(data.get(field.name) ?? "").trim() }));
    const missing = answers.filter(({ field, value }) => !field.optional && !value);
    setErrors(Object.fromEntries(missing.map(({ field }) => [field.name, `${field.label} belum diisi.`])));
    if (missing.length > 0) {
      setSentUrl(null);
      form.querySelector<HTMLElement>(`[name="${missing[0].field.name}"]`)?.focus();
      return;
    }
    const lines = answers.filter(({ value }) => value).map(({ field, value }) => `${field.label}: ${value}`);
    const url = whatsappUrl([intro, "", ...lines].join("\n"));
    window.open(url, "_blank", "noopener,noreferrer");
    setSentUrl(url);
  };

  return (
    <form noValidate onSubmit={submit} className="rounded-[28px] border border-border bg-white p-6 sm:p-8">
      <div className="grid gap-5">
        {fields.map((field) => {
          const inputId = `${id}-${field.name}`;
          const error = errors[field.name];
          const shared = {
            id: inputId,
            name: field.name,
            className: "site-field",
            "aria-invalid": error ? true : undefined,
            "aria-describedby": error ? `${inputId}-error` : undefined,
          };
          return (
            <div key={field.name}>
              <label htmlFor={inputId} className="mb-1.5 block text-base font-semibold text-foreground">
                {field.label}
                {field.optional && <span className="font-normal text-muted"> (boleh kosong)</span>}
              </label>
              {field.options ? (
                <select {...shared} defaultValue="">
                  <option value="">Pilih salah satu</option>
                  {field.options.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              ) : field.multiline ? (
                <textarea {...shared} rows={4} placeholder={field.placeholder} />
              ) : (
                <input {...shared} type="text" placeholder={field.placeholder} autoComplete={field.autoComplete} />
              )}
              {error && (
                <p id={`${inputId}-error`} className="mt-1.5 text-[0.9375rem] font-medium text-danger-text">
                  {error}
                </p>
              )}
            </div>
          );
        })}
      </div>
      <button type="submit" className={buttonClass({ arrow: true, className: "mt-6 w-full sm:w-auto" })}>
        <span>{submitLabel}</span>
        <ButtonArrow />
      </button>
      <div role="status" className="mt-4 text-[0.9375rem]">
        {sentUrl ? (
          <>
            WhatsApp dibuka di tab baru dengan pesan yang sudah terisi. Tinggal tekan kirim. Kalau tidak terbuka,{" "}
            <a href={sentUrl} target="_blank" rel="noopener noreferrer" className="site-link">
              buka lewat tautan ini
            </a>
            .
          </>
        ) : (
          "Isian ini tidak disimpan di Smartify, hanya disiapkan menjadi pesan WhatsApp."
        )}
      </div>
    </form>
  );
}

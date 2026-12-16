"use client";

import { useState } from "react";
import type { FaqGroup } from "./content/faq";
import { FaqAccordion } from "./lists";

export function HelpSearch({ groups }: { groups: FaqGroup[] }) {
  const [query, setQuery] = useState("");
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const results = groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        const text = `${item.question} ${item.answer}`.toLowerCase();
        return words.every((word) => text.includes(word));
      }),
    }))
    .filter((group) => group.items.length > 0);
  const total = results.reduce((sum, group) => sum + group.items.length, 0);

  return (
    <div className="mx-auto max-w-3xl">
      <label htmlFor="cari-bantuan" className="font-semibold text-foreground">
        Cari pertanyaan
      </label>
      <input
        id="cari-bantuan"
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Misalnya: remedial, QRIS, akun siswa"
        className="site-field mt-2"
      />
      <p role="status" className="mt-3 min-h-7 text-base">
        {words.length === 0
          ? ""
          : total === 0
            ? "Belum ada yang cocok. Coba kata lain, atau tanya lewat WhatsApp di bawah."
            : `${total} jawaban ditemukan`}
      </p>
      {results.map((group) => (
        <section key={group.id} aria-labelledby={group.id} className="mt-10">
          <h2 id={group.id} className="mb-4 text-2xl">
            {group.title}
          </h2>
          <FaqAccordion items={group.items} />
        </section>
      ))}
    </div>
  );
}

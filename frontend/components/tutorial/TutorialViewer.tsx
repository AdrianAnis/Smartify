"use client";

import { useState } from "react";
import { TutorialVideo } from "@/components/tutorial/TutorialVideo";
import { WhatsAppSupportLink } from "@/components/support/WhatsAppSupportLink";
import { TUTORIAL_TOPICS } from "@/lib/tutorial/content";

export function TutorialViewer() {
  const [activeId, setActiveId] = useState(TUTORIAL_TOPICS[0].id);
  const topic = TUTORIAL_TOPICS.find((item) => item.id === activeId) ?? TUTORIAL_TOPICS[0];

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-10">
      <nav aria-label="Daftar tutorial">
        <ul className="flex flex-wrap gap-2 lg:flex-col lg:gap-1">
          {TUTORIAL_TOPICS.map((item) => {
            const active = item.id === topic.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => setActiveId(item.id)}
                  aria-current={active ? "true" : undefined}
                  className={`focus-ring min-h-12 w-full rounded-md border px-4 py-2 text-left text-base font-semibold transition-colors ${
                    active
                      ? "border-primary-strong bg-primary-tint text-foreground"
                      : "border-border bg-card text-muted hover:border-primary hover:text-foreground"
                  }`}
                >
                  {item.title}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <article aria-labelledby="topic-title" className="min-w-0">
        <h2 id="topic-title" className="text-xl font-bold text-foreground sm:text-2xl">
          {topic.title}
        </h2>
        <p className="mt-1 text-base text-muted">{topic.summary}</p>

        <div className="mt-5">
          <TutorialVideo key={topic.id} youtubeId={topic.youtubeId} title={topic.title} />
        </div>

        <section aria-labelledby="steps-title" className="mt-8">
          <h3 id="steps-title" className="text-lg font-bold text-foreground">
            Langkah-langkahnya
          </h3>
          <ol className="mt-4 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {topic.steps.map((step, index) => (
              <li key={step.title} className="flex gap-4 px-5 py-4">
                <span className="w-6 shrink-0 text-lg font-bold tabular-nums text-primary-strong">{index + 1}</span>
                <div className="min-w-0">
                  <p className="text-lg font-semibold text-foreground">{step.title}</p>
                  <p className="mt-0.5 text-base text-muted">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {topic.notes.length > 0 && (
          <section aria-labelledby="notes-title" className="mt-6 rounded-md border border-border bg-hero px-5 py-4">
            <h3 id="notes-title" className="text-base font-semibold text-foreground">
              Perlu diingat
            </h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-base text-foreground">
              {topic.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="help-title" className="mt-8 flex flex-col gap-4 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h3 id="help-title" className="text-lg font-bold text-foreground">
              Masih bingung?
            </h3>
            <p className="mt-1 text-base text-muted">Tanyakan langsung ke tim Smartify lewat WhatsApp.</p>
          </div>
          <WhatsAppSupportLink
            message={`Halo Smartify, saya masih bingung tentang ${topic.title}: `}
            className="btn-primary w-full shrink-0 sm:w-auto"
          >
            Tanya lewat WhatsApp
          </WhatsAppSupportLink>
        </section>
      </article>
    </div>
  );
}

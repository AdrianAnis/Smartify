"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { TutorialVideo } from "@/components/tutorial/TutorialVideo";
import { WhatsAppSupportLink } from "@/components/support/WhatsAppSupportLink";
import { TUTORIAL_FEATURES, TUTORIAL_YOUTUBE_ID } from "@/lib/tutorial/content";

export function TutorialViewer() {
  const [activeIndex, setActiveIndex] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const feature = TUTORIAL_FEATURES[activeIndex];

  function moveTab(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = TUTORIAL_FEATURES.length - 1;
    let next = index;
    if (event.key === "ArrowRight") next = index === last ? 0 : index + 1;
    else if (event.key === "ArrowLeft") next = index === 0 ? last : index - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    else return;
    event.preventDefault();
    setActiveIndex(next);
    tabRefs.current[next]?.focus();
  }

  return (
    <div className="mt-8">
      <TutorialVideo youtubeId={TUTORIAL_YOUTUBE_ID} title="Cara memakai Smartify" />

      <div role="tablist" aria-label="Fitur Smartify" className="mt-8 flex w-0 min-w-full gap-1 overflow-x-auto overflow-y-hidden shadow-[inset_0_-1px_0_var(--border)]">
        {TUTORIAL_FEATURES.map((item, index) => {
          const active = index === activeIndex;
          return (
            <button
              key={item.id}
              ref={(node) => {
                tabRefs.current[index] = node;
              }}
              type="button"
              role="tab"
              id={`tab-${item.id}`}
              aria-selected={active}
              aria-controls="tutorial-panel"
              tabIndex={active ? 0 : -1}
              onClick={() => setActiveIndex(index)}
              onKeyDown={(event) => moveTab(event, index)}
              className={`focus-ring focus-visible:[outline-offset:-3px] min-h-12 shrink-0 whitespace-nowrap border-b-2 px-4 text-base font-semibold transition-colors ${
                active ? "border-primary-strong text-foreground" : "border-transparent text-muted hover:text-foreground"
              }`}
            >
              {item.title}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id="tutorial-panel"
        aria-labelledby={`tab-${feature.id}`}
        className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_240px] xl:gap-16"
      >
        <article className="min-w-0">
          <h2 className="text-2xl font-bold text-foreground sm:text-[28px]">{feature.title}</h2>
          <p className="mt-2 max-w-3xl text-lg text-muted">{feature.summary}</p>

          <div className="mt-8 space-y-8">
            {feature.steps.map((step, index) => (
              <section key={step.title} id={`${feature.id}-langkah-${index + 1}`} className="scroll-mt-24">
                <h3 className="text-xl font-bold text-foreground">
                  Langkah {index + 1}: {step.title}
                </h3>
                <p className="mt-2 max-w-3xl text-lg leading-relaxed text-foreground">{step.text}</p>
              </section>
            ))}
          </div>

          {feature.notes.length > 0 && (
            <section className="mt-10 max-w-3xl rounded-md border border-border bg-hero px-5 py-4">
              <h3 className="text-lg font-bold text-foreground">Perlu diingat</h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-lg text-foreground">
                {feature.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </section>
          )}
        </article>

        <aside className="hidden lg:block">
          <nav aria-label="Di halaman ini" className="sticky top-24">
            <p className="text-base font-bold text-foreground">Di halaman ini</p>
            <ul className="mt-3 space-y-1 border-l border-border">
              {feature.steps.map((step, index) => (
                <li key={step.title}>
                  <a
                    href={`#${feature.id}-langkah-${index + 1}`}
                    className="focus-ring -ml-px block border-l-2 border-transparent py-1.5 pl-4 text-base text-muted hover:border-primary-strong hover:text-foreground"
                  >
                    {step.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </aside>
      </div>

      <section aria-labelledby="help-title" className="mt-12 flex flex-col gap-4 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <h2 id="help-title" className="text-lg font-bold text-foreground">
            Masih bingung?
          </h2>
          <p className="mt-1 text-base text-muted">Tanyakan langsung ke tim Smartify lewat WhatsApp.</p>
        </div>
        <WhatsAppSupportLink
          message={`Halo Smartify, saya masih bingung tentang ${feature.title}: `}
          className="btn-primary w-full shrink-0 sm:w-auto"
        >
          Tanya lewat WhatsApp
        </WhatsAppSupportLink>
      </section>
    </div>
  );
}

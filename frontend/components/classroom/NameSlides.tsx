"use client";

import { useRef, useState } from "react";
import { useMediaQuery } from "@/lib/hooks/use-media-query";

const NAMES_PER_SLIDE_MOBILE = 12;
const NAMES_PER_SLIDE_WIDE = 30;

export function NameSlides({ names, selfName }: { names: string[]; selfName: string }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [scrolledSlide, setScrolledSlide] = useState(0);
  const isWide = useMediaQuery("(min-width: 768px)");

  const perSlide = isWide ? NAMES_PER_SLIDE_WIDE : NAMES_PER_SLIDE_MOBILE;
  const slides = Array.from({ length: Math.ceil(names.length / perSlide) }, (_, index) =>
    names.slice(index * perSlide, (index + 1) * perSlide),
  );
  const activeSlide = Math.min(scrolledSlide, slides.length - 1);

  function goTo(index: number) {
    const track = trackRef.current;
    if (track) track.scrollTo({ left: index * track.clientWidth, behavior: "smooth" });
  }

  function handleScroll() {
    const track = trackRef.current;
    if (track) setScrolledSlide(Math.round(track.scrollLeft / track.clientWidth));
  }

  return (
    <div className="w-full">
      <div
        ref={trackRef}
        onScroll={handleScroll}
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((slide, index) => (
          <ul
            key={slide[0]}
            aria-label={`Halaman ${index + 1} dari ${slides.length}`}
            className="flex w-full shrink-0 snap-center flex-wrap content-start justify-center gap-3"
          >
            {slide.map((name) => (
              <li
                key={name}
                className={`max-w-full animate-[pop-in_220ms_ease-out] break-words rounded-xl px-6 py-3 text-base font-semibold motion-reduce:animate-none ${
                  name === selfName ? "bg-card text-primary-strong" : "bg-white/15 text-white"
                }`}
              >
                {name}
              </li>
            ))}
          </ul>
        ))}
      </div>

      {slides.length > 1 && (
        <div className="mt-3 flex justify-center">
          {slides.map((slide, index) => (
            <button
              key={slide[0]}
              type="button"
              onClick={() => goTo(index)}
              aria-label={`Halaman ${index + 1}`}
              aria-current={index === activeSlide}
              className="focus-ring flex h-8 w-7 items-center justify-center rounded-md"
            >
              <span
                className={`h-2.5 rounded-full transition-all motion-reduce:transition-none ${
                  index === activeSlide ? "w-6 bg-white" : "w-2.5 bg-white/40"
                }`}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

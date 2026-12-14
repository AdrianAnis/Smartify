import Image from "next/image";

export function QuestionFigure({ src, className = "mt-3" }: { src: string | null | undefined; className?: string }) {
  if (!src) return null;
  return (
    <Image
      src={src}
      alt="Gambar untuk soal ini"
      width={768}
      height={576}
      unoptimized
      className={`h-auto max-h-80 w-auto max-w-full rounded-xl border border-border ${className}`}
    />
  );
}

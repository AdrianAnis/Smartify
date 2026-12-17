import { TutorialViewer } from "@/components/tutorial/TutorialViewer";

export default function TutorialPage() {
  return (
    <div>
      <h1 className="text-[28px] font-bold leading-tight tracking-[-0.02em] text-foreground sm:text-[32px]">Tutorial</h1>
      <p className="mt-2 max-w-2xl text-base text-muted">Pilih fitur yang ingin dipelajari. Setiap bagian punya video dan langkah-langkah tertulis.</p>
      <TutorialViewer />
    </div>
  );
}

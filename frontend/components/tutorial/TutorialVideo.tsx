const YOUTUBE_ID = /^[\w-]{11}$/;

export function TutorialVideo({ youtubeId, title }: { youtubeId: string | null; title: string }) {
  if (youtubeId && YOUTUBE_ID.test(youtubeId)) {
    return (
      <div className="aspect-video overflow-hidden rounded-xl border border-border bg-foreground">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0`}
          title={`Video tutorial: ${title}`}
          loading="lazy"
          allow="accelerometer; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="h-full w-full"
        />
      </div>
    );
  }

  return (
    <div className="flex aspect-video flex-col items-center justify-center rounded-xl border border-border bg-soft px-6 text-center">
      <p className="text-lg font-semibold text-foreground">Video belum tersedia</p>
      <p className="mt-1 max-w-sm text-base text-muted">Video tutorial sedang disiapkan. Sementara itu, baca langkah-langkah tertulis di bawah.</p>
    </div>
  );
}

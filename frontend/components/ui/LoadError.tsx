interface LoadErrorProps {
  title: string;
  message: string;
  onRetry: () => void;
}

export function LoadError({ title, message, onRetry }: LoadErrorProps) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-4 rounded-xl border border-danger-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <p className="text-lg font-semibold text-danger-text">{title}</p>
        <p className="mt-1 text-base text-muted">{message}. Periksa koneksi internet, lalu coba lagi.</p>
      </div>
      <button type="button" onClick={onRetry} className="btn-outline w-full shrink-0 sm:w-auto">
        Coba lagi
      </button>
    </div>
  );
}

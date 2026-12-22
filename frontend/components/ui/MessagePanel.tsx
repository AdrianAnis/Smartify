import type { ReactNode } from "react";

interface MessagePanelProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function MessagePanel({ title, description, action }: MessagePanelProps) {
  return (
    <div className="rounded-xl border border-border bg-card px-6 py-12 text-center">
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-base text-muted">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

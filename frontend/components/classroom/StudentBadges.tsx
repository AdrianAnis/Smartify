import { AlertTriangle } from "lucide-react";

export function PassBadge({ passed }: { passed: boolean }) {
  return (
    <span
      className={`rounded-md px-2 py-0.5 text-sm font-semibold ${
        passed ? "bg-success-subtle text-success-text" : "bg-danger-subtle text-danger-text"
      }`}
    >
      {passed ? "Lulus" : "Remedial"}
    </span>
  );
}

export function TabSwitchBadge({ count, label }: { count: number; label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-danger-subtle px-2.5 py-0.5 text-sm font-medium text-danger-text">
      <AlertTriangle className="h-3 w-3" aria-hidden="true" />
      {label && `${label} `}
      {count}x
    </span>
  );
}

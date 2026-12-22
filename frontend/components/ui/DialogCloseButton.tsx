import type { Ref } from "react";
import { IconClose } from "@/components/icons/SmartifyIcons";

interface DialogCloseButtonProps {
  onClick: () => void;
  disabled?: boolean;
  autoFocus?: boolean;
  className?: string;
  ref?: Ref<HTMLButtonElement>;
}

export function DialogCloseButton({ onClick, disabled = false, autoFocus = false, className = "", ref }: DialogCloseButtonProps) {
  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      disabled={disabled}
      autoFocus={autoFocus}
      aria-label="Tutup"
      title="Tutup"
      className={`focus-ring inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-soft hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      <IconClose className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}

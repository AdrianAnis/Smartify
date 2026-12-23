"use client";

import { FormDialog } from "@/components/ui/FormDialog";
import { markInstalled, showInstallPrompt } from "@/lib/pwa/install-prompt";
import type { InstallMethod } from "@/lib/pwa/use-install-method";

const IOS_STEPS = [
  "Buka menu Bagikan di browser. Kalau tidak terlihat, ketuk tombol titik tiga dulu.",
  "Pilih Tambah ke Layar Utama.",
  "Ketuk Tambah. Ikon Smartify muncul di layar utama.",
];

interface InstallDialogProps {
  open: boolean;
  method: InstallMethod;
  onClose: () => void;
}

export function InstallDialog({ open, method, onClose }: InstallDialogProps) {
  const ios = method === "ios";

  const confirm = () => {
    onClose();
    if (ios) markInstalled();
    else void showInstallPrompt();
  };

  return (
    <FormDialog
      open={open}
      title="Pasang aplikasi Smartify"
      description="Buka Smartify langsung dari ikon di perangkat Anda, tanpa mengetik alamat."
      onClose={onClose}
    >
      {ios && (
        <ol className="mb-6 list-decimal space-y-3 pl-5 text-base text-foreground">
          {IOS_STEPS.map((step) => (
            <li key={step} className="pl-1">
              {step}
            </li>
          ))}
        </ol>
      )}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" onClick={onClose} className="btn-outline w-full sm:w-auto">
          Nanti saja
        </button>
        <button type="button" onClick={confirm} className="btn-primary w-full sm:w-auto">
          {ios ? "Sudah saya pasang" : "Pasang aplikasi"}
        </button>
      </div>
    </FormDialog>
  );
}

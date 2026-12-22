"use client";

import { useRef, useState } from "react";
import { QRCodeCanvas, QRCodeSVG } from "qrcode.react";
import { CheckIcon, CopyIcon, DownloadIcon, Maximize2Icon, QrCodeIcon, RefreshCwIcon } from "lucide-react";
import { QrLayarPenuh } from "@/components/kelas/QrLayarPenuh";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { FormDialog } from "@/components/ui/FormDialog";
import { errorMessage, postJson } from "@/lib/api/client";
import { gabungPath } from "@/lib/kelas/format";

interface KodeKelasButtonProps {
  kelasId: string;
  kode: string;
  onKodeChange: (kode: string) => void;
}

export function KodeKelasButton({ kelasId, kode, onKodeChange }: KodeKelasButtonProps) {
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [regenError, setRegenError] = useState("");

  const joinUrl = `${typeof window === "undefined" ? "" : window.location.origin}${gabungPath(kode)}`;
  const spokenKode = kode.split("").join(" ");

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const downloadQr = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = `qr-kelas-${kode}.png`;
    link.click();
  };

  const regenerate = async () => {
    setRegenerating(true);
    setRegenError("");
    try {
      const result = await postJson<{ kode: string }>(`/api/kelas/${kelasId}/kode`, {}, "Kode baru belum bisa dibuat");
      onKodeChange(result.kode);
      setConfirmOpen(false);
    } catch (err) {
      setRegenError(errorMessage(err, "Kode baru belum bisa dibuat"));
    } finally {
      setRegenerating(false);
    }
  };

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn-primary min-w-0 flex-1 sm:flex-none">
        <QrCodeIcon className="h-5 w-5" aria-hidden="true" />
        Kode dan QR
      </button>

      <FormDialog
        open={open}
        title="Kode kelas"
        description="Siswa memindai QR atau mengetik kode ini, lalu Anda menyetujui permintaannya."
        closeDisabled={confirmOpen || fullscreen}
        onClose={() => setOpen(false)}
      >
        <div className="mx-auto w-full max-w-80 rounded-md border border-border bg-white p-3">
          <QRCodeSVG value={joinUrl} size={640} level="M" title={`QR untuk bergabung ke kelas dengan kode ${kode}`} className="h-auto w-full" />
        </div>
        <QRCodeCanvas ref={canvasRef} value={joinUrl} size={1024} marginSize={4} level="M" className="hidden" aria-hidden="true" />
        <p className="mt-4 text-center font-mono text-4xl font-bold tracking-[0.15em] text-foreground" aria-label={`Kode kelas ${spokenKode}`}>
          {kode}
        </p>
        <p role="status" className="sr-only">
          {copied ? "Tautan gabung tersalin" : ""}
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <button type="button" onClick={() => setConfirmOpen(true)} className="btn-outline min-h-11 px-4 py-2">
            <RefreshCwIcon className="h-4 w-4" aria-hidden="true" />
            Ganti kode
          </button>
          <button
            type="button"
            onClick={copyLink}
            aria-label={copied ? "Tautan gabung tersalin" : "Salin tautan gabung"}
            title={copied ? "Tautan tersalin" : "Salin tautan gabung"}
            className="btn-outline h-11 min-h-11 w-11 px-0"
          >
            {copied ? <CheckIcon className="h-5 w-5" aria-hidden="true" /> : <CopyIcon className="h-5 w-5" aria-hidden="true" />}
          </button>
          <button type="button" onClick={downloadQr} aria-label="Unduh QR" title="Unduh QR" className="btn-outline h-11 min-h-11 w-11 px-0">
            <DownloadIcon className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setFullscreen(true)}
            aria-label="Tampilkan QR layar penuh"
            title="Layar penuh"
            className="btn-outline h-11 min-h-11 w-11 px-0"
          >
            <Maximize2Icon className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        {fullscreen && <QrLayarPenuh value={joinUrl} kode={kode} onClose={() => setFullscreen(false)} />}
      </FormDialog>

      <ConfirmDialog
        open={confirmOpen}
        title="Ganti kode kelas?"
        description="Kode dan QR lama langsung tidak berlaku. Siswa yang sudah bergabung tetap menjadi anggota."
        confirmLabel="Ganti kode"
        loadingLabel="Mengganti kode..."
        tone="primary"
        loading={regenerating}
        error={regenError}
        onConfirm={regenerate}
        onCancel={() => {
          setConfirmOpen(false);
          setRegenError("");
        }}
      />
    </>
  );
}

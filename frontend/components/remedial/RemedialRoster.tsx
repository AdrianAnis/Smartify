"use client";

import { useEffect, useState } from "react";
import { errorMessage, postJson, requestJson } from "@/lib/api/client";

interface RosterData {
  peserta: string[];
  kandidat: string[];
  bisaDiubah: boolean;
}

type LoadState = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; data: RosterData };

export function RemedialRoster({ quizId }: { quizId: string }) {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [reloadKey, setReloadKey] = useState(0);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    requestJson<RosterData>(`/api/quiz/${quizId}/remedial-peserta`, undefined, "Daftar peserta remedial belum bisa dimuat")
      .then((data) => {
        if (!cancelled) setState({ status: "ready", data });
      })
      .catch((err: unknown) => {
        if (!cancelled) setState({ status: "error", message: errorMessage(err, "Daftar peserta remedial belum bisa dimuat") });
      });
    return () => {
      cancelled = true;
    };
  }, [quizId, reloadKey]);

  const togglePick = (nama: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(nama)) next.delete(nama);
      else next.add(nama);
      return next;
    });

  const handleAdd = async () => {
    setSaving(true);
    setError("");
    try {
      const data = await postJson<RosterData>(
        `/api/quiz/${quizId}/remedial-peserta`,
        { nama: [...picked] },
        "Siswa belum berhasil ditambahkan",
      );
      setState({ status: "ready", data });
      setPicked(new Set());
    } catch (err) {
      setError(errorMessage(err, "Siswa belum berhasil ditambahkan. Coba lagi."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-labelledby="remedial-roster-title" className="rounded-xl border border-border bg-card p-5 sm:p-6">
      <h2 id="remedial-roster-title" className="text-xl font-bold text-foreground">
        Peserta remedial
      </h2>
      <p className="mt-1 text-base text-muted">Hanya siswa di daftar ini yang bisa bergabung, nama lain ditolak saat masuk. Karena siswa masuk dengan mengetik nama, sistem belum bisa memastikan orangnya sama. Awasi kelas saat remedial berlangsung.</p>

      {state.status === "loading" && (
        <p role="status" className="mt-4 text-base text-muted">
          Memuat daftar peserta...
        </p>
      )}

      {state.status === "error" && (
        <div role="alert" className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <p className="text-base text-danger-text">{state.message}</p>
          <button
            type="button"
            onClick={() => {
              setState({ status: "loading" });
              setReloadKey((key) => key + 1);
            }}
            className="btn-outline w-full sm:w-auto"
          >
            Coba lagi
          </button>
        </div>
      )}

      {state.status === "ready" && (
        <>
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Siswa yang boleh bergabung">
            {state.data.peserta.map((nama) => (
              <li key={nama} className="rounded-md border border-border bg-soft px-3 py-1.5 text-base text-foreground">
                {nama}
              </li>
            ))}
          </ul>

          {state.data.bisaDiubah && state.data.kandidat.length > 0 && (
            <fieldset className="mt-5">
              <legend className="text-base font-semibold text-foreground">Tambah siswa dari kuis asal</legend>
              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {state.data.kandidat.map((nama, index) => (
                  <label
                    key={nama}
                    htmlFor={`kandidat-${index}`}
                    className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-border px-3 py-2 hover:bg-soft"
                  >
                    <input
                      id={`kandidat-${index}`}
                      type="checkbox"
                      checked={picked.has(nama)}
                      onChange={() => togglePick(nama)}
                      className="h-5 w-5 shrink-0 accent-[var(--primary-strong)]"
                    />
                    <span className="text-base text-foreground">{nama}</span>
                  </label>
                ))}
              </div>
              {error && (
                <p role="alert" className="mt-3 text-base text-danger-text">
                  {error}
                </p>
              )}
              <button type="button" onClick={handleAdd} disabled={saving || picked.size === 0} className="btn-primary mt-4 w-full sm:w-auto">
                {saving ? "Menambahkan..." : picked.size > 0 ? `Tambahkan ${picked.size} siswa` : "Tambahkan siswa"}
              </button>
            </fieldset>
          )}

          {!state.data.bisaDiubah && (
            <p className="mt-4 text-base text-muted">Kuis sudah dimulai, jadi daftar peserta tidak bisa diubah lagi.</p>
          )}
        </>
      )}
    </section>
  );
}

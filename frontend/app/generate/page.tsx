"use client";

import { QUIZ_TITLE_MAX_LENGTH } from "@/lib/quiz/editable";
import { use, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { IconCheck, IconClose, IconPaper, IconUpload } from "@/components/icons/SmartifyIcons";
import { WizardProgress } from "@/components/ui/WizardProgress";
import { ChoiceCard } from "@/components/ui/ChoiceCard";
import { FieldError, NumberField, inRange } from "@/components/ui/NumberField";
import { Skeleton } from "@/components/ui/Skeleton";
import { usePlanSummary } from "@/lib/subscription/use-plan-summary";
import { DIFFICULTY_LABELS, QUIZ_TYPE_LABELS } from "@/lib/quiz/labels";
import { MAX_MATERIAL_PHOTOS } from "@/lib/quiz/material-photos";
import { PhotoReadError, compressPhoto } from "@/lib/quiz/compress-photo";
import type { CropRect, Rotation } from "@/lib/quiz/crop";
import { PhotoCropper } from "@/components/quiz/PhotoCropper";
import { KelasPicker } from "@/components/kelas/KelasPicker";
import { readJson } from "@/lib/api/client";
import { useResource } from "@/lib/api/use-resource";
import type { KelasListResponse } from "@/lib/kelas/types";

type QuizType = "pilihan_ganda" | "isian_singkat" | "campuran";
type Difficulty = "easy" | "medium" | "hard";
type MaterialKind = "pdf" | "photos";
type MaterialPhoto = { file: File; url: string };

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const STEPS = ["Unggah materi", "Atur soal", "Konfirmasi"];
const LOADING_STEPS = [
  "Mengunggah materi",
  "Membaca isi materi",
  "Menyusun soal per topik",
  "Membuat kunci jawaban dan penjelasan",
  "Menyimpan kuis",
];
const PRO_NOTE = "Khusus paket Pro";

const QUIZ_TYPES: { value: QuizType; description: string; pro: boolean }[] = [
  { value: "pilihan_ganda", description: "Siswa memilih satu jawaban dari beberapa pilihan.", pro: false },
  { value: "isian_singkat", description: "Siswa menulis jawaban pendek.", pro: false },
  { value: "campuran", description: "Gabungan pilihan ganda dan isian singkat.", pro: true },
];

const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard"];

type FieldKey = "file" | "title" | "pilgan" | "isian" | "total" | "duration" | "kkm";

const FIELD_LABELS: Record<FieldKey, string> = {
  file: "materi",
  title: "nama kuis",
  pilgan: "jumlah soal pilihan ganda",
  isian: "jumlah soal isian singkat",
  total: "jumlah soal",
  duration: "durasi",
  kkm: "KKM",
};

const STEP_FIELDS: FieldKey[][] = [["file"], ["title", "pilgan", "isian", "total", "duration", "kkm"], []];

interface GenerateQuizPageProps {
  searchParams: Promise<{ kelas?: string }>;
}

export default function GenerateQuizPage({ searchParams }: GenerateQuizPageProps) {
  const { kelas: kelasParam } = use(searchParams);
  const router = useRouter();
  const kelasState = useResource<KelasListResponse>("/api/kelas", "Daftar kelas belum bisa dimuat");
  const [kelasPick, setKelasPick] = useState<string | null>(null);
  const planState = usePlanSummary();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const photosRef = useRef<MaterialPhoto[]>([]);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const [step, setStep] = useState(0);
  const [showErrors, setShowErrors] = useState(false);
  const [materialKind, setMaterialKind] = useState<MaterialKind>("pdf");
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const [photos, setPhotos] = useState<MaterialPhoto[]>([]);
  const [photoError, setPhotoError] = useState("");
  const [preparingPhotos, setPreparingPhotos] = useState(false);
  const [cropQueue, setCropQueue] = useState<File[]>([]);
  const [cropTotal, setCropTotal] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [title, setTitle] = useState("");
  const [quizType, setQuizType] = useState<QuizType>("pilihan_ganda");
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [pilganCount, setPilganCount] = useState<number | null>(10);
  const [isianCount, setIsianCount] = useState<number | null>(5);
  const [duration, setDuration] = useState<number | null>(45);
  const [kkm, setKkm] = useState<number | null>(75);

  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [done, setDone] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  useEffect(() => () => photosRef.current.forEach((photo) => URL.revokeObjectURL(photo.url)), []);

  if (planState.status === "loading") {
    return (
      <div aria-busy="true">
        <span className="sr-only" role="status">
          Memuat formulir buat kuis
        </span>
        <Skeleton className="h-9 w-56" />
        <Skeleton className="mt-6 h-3 w-full" />
        <Skeleton className="mt-8 h-72 w-full" />
      </div>
    );
  }

  const plan = planState.status === "ready" ? planState.summary.plan : null;
  const remaining = planState.status === "ready" ? planState.summary.generation.remaining : null;

  if (!plan || remaining === 0) {
    const noPlan = !plan;
    return (
      <div>
        <h1 className="text-[28px] font-bold leading-tight tracking-[-0.02em] text-foreground sm:text-[32px]">Buat kuis</h1>
        <div className="mt-6 rounded-xl border border-border bg-card p-6 sm:p-8">
          <h2 className="text-xl font-bold text-foreground">
            {planState.status === "error"
              ? "Info paket belum bisa dimuat"
              : noPlan
                ? "Belum ada paket aktif"
                : "Kuota buat kuis bulan ini sudah habis"}
          </h2>
          <p className="mt-2 text-base text-muted">
            {planState.status === "error"
              ? "Muat ulang halaman ini sebentar lagi. Kalau masih gagal, buka halaman paket dan tagihan."
              : noPlan
                ? "Pilih paket dulu supaya bisa membuat kuis dari materi PDF atau foto."
                : "Perpanjang atau naikkan paket supaya bisa membuat kuis lagi."}
          </p>
          <Link href="/dashboard/billing" className="btn-primary mt-6 w-full sm:w-auto">
            Buka paket dan tagihan
          </Link>
        </div>
      </div>
    );
  }

  const maxQuestions = plan.maxQuestionsPerGenerate;
  const pilgan = quizType === "isian_singkat" ? 0 : pilganCount ?? 0;
  const isian = quizType === "pilihan_ganda" ? 0 : isianCount ?? 0;
  const totalQuestions = pilgan + isian;
  const overLimit = maxQuestions !== null && totalQuestions > maxQuestions;

  const errors: Record<FieldKey, string> = {
    file:
      materialKind === "pdf"
        ? !file
          ? "Pilih file PDF materi dulu."
          : ""
        : photos.length === 0
          ? "Pilih minimal 1 foto halaman materi."
          : "",
    title: !title.trim() ? "Masukkan nama kuis." : "",
    pilgan: quizType !== "isian_singkat" && !inRange(pilganCount, 1, Number.MAX_SAFE_INTEGER) ? "Isi minimal 1 soal." : "",
    isian: quizType !== "pilihan_ganda" && !inRange(isianCount, 1, Number.MAX_SAFE_INTEGER) ? "Isi minimal 1 soal." : "",
    total: overLimit ? `Total ${totalQuestions} soal. Paket ${plan.name} maksimal ${maxQuestions} soal per kuis.` : "",
    duration: !inRange(duration, 1, 180) ? "Isi 1 sampai 180 menit." : "",
    kkm: !inRange(kkm, 0, 100) ? "Isi 0 sampai 100." : "",
  };
  const stepValid = [
    !errors.file,
    !errors.title && !errors.pilgan && !errors.isian && !errors.total && !errors.duration && !errors.kkm,
    true,
  ];

  const goToStep = (next: number) => {
    setStep(next);
    setShowErrors(false);
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  const handleNext = () => {
    if (!stepValid[step]) {
      setShowErrors(true);
      return;
    }
    goToStep(step + 1);
  };

  const selectFile = (selected: File | undefined) => {
    setFileError("");
    if (!selected) return;
    if (selected.type !== "application/pdf" && !selected.name.toLowerCase().endsWith(".pdf")) {
      setFileError("File harus berformat PDF.");
      return;
    }
    if (selected.size > MAX_FILE_SIZE) {
      setFileError("Ukuran file maksimal 10 MB. Coba kecilkan atau pisah PDF-nya.");
      return;
    }
    setFile(selected);
  };

  const selectPhotos = (selected: FileList | null) => {
    setPhotoError("");
    if (!selected || selected.length === 0) return;
    const slots = MAX_MATERIAL_PHOTOS - photos.length;
    const picked = Array.from(selected).slice(0, slots);
    if (selected.length > slots) {
      setPhotoError(`Maksimal ${MAX_MATERIAL_PHOTOS} foto. Hanya ${picked.length} foto pertama yang ditambahkan.`);
    }
    if (picked.length === 0) return;

    setCropTotal(picked.length);
    setCropQueue(picked);
  };

  const finishCrop = () => setCropQueue((queue) => queue.slice(1));

  const applyCrop = async (crop: CropRect, rotation: Rotation) => {
    const current = cropQueue[0];
    if (!current) return;
    setPreparingPhotos(true);
    try {
      const cropped = await compressPhoto(current, crop, rotation);
      setPhotos((existing) => [...existing, { file: cropped, url: URL.createObjectURL(cropped) }]);
    } catch (err) {
      setPhotoError(err instanceof PhotoReadError ? err.message : "Foto belum bisa diproses. Coba pilih foto lain.");
    } finally {
      setPreparingPhotos(false);
      finishCrop();
    }
  };

  const removePhoto = (index: number) => {
    setPhotoError("");
    setPhotos((current) => {
      URL.revokeObjectURL(current[index].url);
      return current.filter((_, i) => i !== index);
    });
  };

  const handleGenerate = async () => {
    if (!stepValid[0] || !stepValid[1]) return;
    setSubmitError("");
    setDone(false);
    setLoading(true);
    setLoadingStep(0);

    const timer = setInterval(() => {
      setLoadingStep((current) => Math.min(current + 1, LOADING_STEPS.length - 1));
    }, 6000);

    try {
      const formData = new FormData();
      if (materialKind === "pdf" && file) formData.append("file", file);
      if (materialKind === "photos") photos.forEach((photo) => formData.append("photos", photo.file));
      formData.append("title", title.trim());
      formData.append("type", quizType);
      formData.append("difficulty", difficulty);
      formData.append("pilganCount", String(pilgan));
      formData.append("isianCount", String(isian));
      formData.append("duration", String(duration));
      formData.append("kkm", String(kkm));
      if (selectedKelas) formData.append("kelasId", selectedKelas.id);

      const res = await fetch("/api/generate", { method: "POST", body: formData });
      const data = await readJson(res);
      if (!res.ok) throw new Error(data.error || "Kuis belum berhasil dibuat");

      setLoadingStep(LOADING_STEPS.length);
      setDone(true);
      setTimeout(() => router.push(`/quiz/${data.quizId}`), 1000);
    } catch (err) {
      setSubmitError(err instanceof Error && err.message ? err.message : "Kuis belum berhasil dibuat");
      setLoading(false);
    } finally {
      clearInterval(timer);
    }
  };

  const kelasAktif = kelasState.state.status === "ready" ? kelasState.state.data.kelas.filter((item) => !item.isArchived) : [];
  const kelasDariTautan = kelasAktif.some((item) => item.id === kelasParam) ? (kelasParam ?? "") : "";
  const selectedKelasId = kelasPick ?? kelasDariTautan;
  const selectedKelas = kelasAktif.find((item) => item.id === selectedKelasId);

  const missingFields = STEP_FIELDS[step].filter((key) => errors[key]).map((key) => FIELD_LABELS[key]);
  const fieldError = (key: FieldKey) => (showErrors && errors[key] ? errors[key] : undefined);
  const summaryRows = [
    { label: "Materi", value: materialKind === "pdf" ? file?.name ?? "" : `${photos.length} foto halaman` },
    { label: "Judul", value: title.trim() },
    { label: "Jenis soal", value: QUIZ_TYPE_LABELS[quizType] },
    { label: "Jumlah soal", value: `${totalQuestions} soal` },
    { label: "Tingkat kesulitan", value: DIFFICULTY_LABELS[difficulty] },
    { label: "Durasi dan KKM", value: `${duration} menit, KKM ${kkm}` },
    { label: "Kelas", value: selectedKelas ? selectedKelas.nama : "Tanpa kelas" },
  ];

  return (
    <div>
      <h1 className="text-[28px] font-bold leading-tight tracking-[-0.02em] text-foreground sm:text-[32px]">Buat kuis</h1>
      <p className="mt-2 text-base text-muted">
        Paket {plan.name}
        {remaining !== null ? `, sisa kuota ${remaining} kuis bulan ini.` : "."}
      </p>

      <div className="mt-6">
        <WizardProgress steps={STEPS} current={step} />
      </div>

      <section aria-labelledby="step-title" className="mt-6 rounded-xl border border-border bg-card p-5 sm:p-8">
        <h2 id="step-title" ref={headingRef} tabIndex={-1} className="text-xl font-bold text-foreground outline-none">
          {STEPS[step]}
        </h2>

        {step === 0 && (
          <div className="mt-5">
            <p className="text-base text-muted">
              Pilih materi pelajaran dari file PDF atau foto halaman buku. Smartify menyusun soal dari isinya.
            </p>
            <fieldset className="mt-5">
              <legend className="sr-only">Bentuk materi</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <ChoiceCard
                  name="material"
                  value="pdf"
                  checked={materialKind === "pdf"}
                  onSelect={() => setMaterialKind("pdf")}
                  title="File PDF"
                  description="Materi yang sudah berbentuk file."
                />
                <ChoiceCard
                  name="material"
                  value="photos"
                  checked={materialKind === "photos"}
                  onSelect={() => setMaterialKind("photos")}
                  title="Foto halaman buku"
                  description={`Foto dari buku cetak, maksimal ${MAX_MATERIAL_PHOTOS} foto.`}
                />
              </div>
            </fieldset>
            {materialKind === "pdf" ? (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  className="sr-only"
                  tabIndex={-1}
                  aria-hidden="true"
                  onChange={(e) => {
                    selectFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                {file ? (
                  <div className="mt-5 flex flex-col gap-4 rounded-xl border border-primary bg-primary-tint p-5 sm:flex-row sm:items-center">
                    <IconPaper className="h-8 w-8 shrink-0 text-primary-strong" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="break-all text-base font-semibold text-foreground">{file.name}</p>
                      <p className="text-base text-muted">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                    <button type="button" onClick={() => fileInputRef.current?.click()} className="btn-outline w-full sm:w-auto">
                      Ganti file
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      selectFile(e.dataTransfer.files[0]);
                    }}
                    aria-describedby={fieldError("file") || fileError ? "file-error" : "file-hint"}
                    className={`focus-ring mt-5 flex w-full flex-col items-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
                      isDragging ? "border-primary bg-primary-tint" : "border-field-border hover:border-primary"
                    }`}
                  >
                    <IconUpload className="h-8 w-8 text-primary-strong" aria-hidden="true" />
                    <span className="mt-3 text-lg font-semibold text-foreground">Pilih file PDF</span>
                    <span id="file-hint" className="mt-1 text-base text-muted">
                      Atau tarik file ke kotak ini. Maksimal 10 MB.
                    </span>
                  </button>
                )}
                {(fileError || fieldError("file")) && <FieldError id="file-error" message={fileError || errors.file} />}
                <p className="mt-5 text-base text-muted">
                  Hasil paling bagus dari PDF berisi teks. Kalau PDF-nya hasil scan, pilih Foto halaman buku.
                </p>
              </>
            ) : (
              <>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="sr-only"
                  tabIndex={-1}
                  aria-hidden="true"
                  onChange={(e) => {
                    selectPhotos(e.target.files);
                    e.target.value = "";
                  }}
                />
                {cropQueue[0] && (
                  <PhotoCropper
                    key={cropTotal - cropQueue.length}
                    file={cropQueue[0]}
                    position={cropTotal - cropQueue.length + 1}
                    total={cropTotal}
                    busy={preparingPhotos}
                    onApply={applyCrop}
                    onSkip={finishCrop}
                  />
                )}
                {photos.length > 0 && (
                  <>
                    <p className="mt-5 text-base font-semibold text-foreground">
                      {photos.length} dari {MAX_MATERIAL_PHOTOS} foto
                    </p>
                    <ol className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-5">
                      {photos.map((photo, index) => (
                        <li key={photo.url} className="relative overflow-hidden rounded-xl border border-border bg-soft">
                          <Image
                            src={photo.url}
                            alt={`Halaman ${index + 1}`}
                            width={240}
                            height={320}
                            unoptimized
                            className="aspect-[3/4] w-full object-cover"
                          />
                          <span className="absolute left-1.5 top-1.5 rounded-sm bg-card px-1.5 text-sm font-semibold text-foreground">
                            {index + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => removePhoto(index)}
                            aria-label={`Hapus foto halaman ${index + 1}`}
                            className="focus-ring absolute right-1 top-1 flex h-9 w-9 items-center justify-center rounded-md bg-card text-foreground hover:text-danger-text"
                          >
                            <IconClose className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ol>
                  </>
                )}
                {photos.length < MAX_MATERIAL_PHOTOS &&
                  (photos.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      disabled={preparingPhotos}
                      aria-describedby={fieldError("file") || photoError ? "photo-error" : "photo-hint"}
                      className="focus-ring mt-5 flex w-full flex-col items-center rounded-xl border-2 border-dashed border-field-border px-6 py-10 text-center transition-colors hover:border-primary"
                    >
                      <IconUpload className="h-8 w-8 text-primary-strong" aria-hidden="true" />
                      <span className="mt-3 text-lg font-semibold text-foreground">
                        {preparingPhotos ? "Menyiapkan foto..." : "Pilih foto"}
                      </span>
                      <span id="photo-hint" className="mt-1 text-base text-muted">
                        Ambil dari kamera atau galeri, lalu potong sebelum dipakai. Satu halaman per foto.
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      disabled={preparingPhotos}
                      className="btn-outline mt-4 w-full sm:w-auto"
                    >
                      {preparingPhotos ? "Menyiapkan foto..." : "Tambah foto"}
                    </button>
                  ))}
                {(photoError || fieldError("file")) && <FieldError id="photo-error" message={photoError || errors.file} />}
                <p className="mt-5 text-base text-muted">
                  Foto tegak lurus dengan cahaya cukup, dan pastikan seluruh tulisan di halaman terlihat jelas.
                </p>
              </>
            )}
          </div>
        )}

        {step === 1 && (
          <div className="mt-5 space-y-6">
            {kelasAktif.length > 0 && (
              <KelasPicker id="kelas" kelas={kelasAktif} value={selectedKelasId} onChange={setKelasPick} />
            )}

            <div>
              <label htmlFor="title" className="mb-2 block text-base font-semibold text-foreground">
                Nama kuis
              </label>
              <input
                id="title"
                type="text"
                value={title}
                maxLength={QUIZ_TITLE_MAX_LENGTH}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Ulangan Harian Biologi, Fotosintesis"
                aria-invalid={Boolean(fieldError("title"))}
                aria-describedby={fieldError("title") ? "title-error" : undefined}
                className={`field-input px-4 ${fieldError("title") ? "border-danger-text" : ""}`}
              />
              {fieldError("title") && <FieldError id="title-error" message={errors.title} />}
            </div>

            <fieldset>
              <legend className="mb-2 text-base font-semibold text-foreground">Jenis soal</legend>
              <div className="grid gap-3 sm:grid-cols-3">
                {QUIZ_TYPES.map((option) => (
                  <ChoiceCard
                    key={option.value}
                    name="quiz-type"
                    value={option.value}
                    checked={quizType === option.value}
                    onSelect={() => setQuizType(option.value)}
                    title={QUIZ_TYPE_LABELS[option.value]}
                    description={option.description}
                    disabled={option.pro && !plan.mixedQuestionTypes}
                    lockedNote={PRO_NOTE}
                  />
                ))}
              </div>
            </fieldset>

            <div>
              <div className={quizType === "campuran" ? "grid gap-4 sm:grid-cols-2" : ""}>
                {quizType !== "isian_singkat" && (
                  <NumberField
                    id="pilgan-count"
                    label={quizType === "campuran" ? "Jumlah soal pilihan ganda" : "Jumlah soal"}
                    value={pilganCount}
                    onChange={setPilganCount}
                    suffix="soal"
                    error={fieldError("pilgan")}
                  />
                )}
                {quizType !== "pilihan_ganda" && (
                  <NumberField
                    id="isian-count"
                    label={quizType === "campuran" ? "Jumlah soal isian" : "Jumlah soal"}
                    value={isianCount}
                    onChange={setIsianCount}
                    suffix="soal"
                    error={fieldError("isian")}
                  />
                )}
              </div>
              <p className={`mt-2 text-base ${errors.total ? "font-medium text-danger-text" : "text-muted"}`}>
                {errors.total ||
                  (maxQuestions !== null
                    ? `Total ${totalQuestions} soal. Paket ${plan.name} maksimal ${maxQuestions} soal per kuis.`
                    : `Total ${totalQuestions} soal.`)}
              </p>
            </div>

            <fieldset>
              <legend className="mb-2 text-base font-semibold text-foreground">Tingkat kesulitan</legend>
              <div className="grid gap-3 sm:grid-cols-3">
                {DIFFICULTIES.map((value) => (
                  <ChoiceCard
                    key={value}
                    name="difficulty"
                    value={value}
                    checked={difficulty === value}
                    onSelect={() => setDifficulty(value)}
                    title={DIFFICULTY_LABELS[value]}
                    disabled={value === "hard" && !plan.hardDifficulty}
                    lockedNote={PRO_NOTE}
                  />
                ))}
              </div>
            </fieldset>

            <div className="grid gap-4 sm:grid-cols-2">
              <NumberField id="duration" label="Durasi" value={duration} onChange={setDuration} suffix="menit" error={fieldError("duration")} />
              <NumberField id="kkm" label="KKM (nilai lulus)" value={kkm} onChange={setKkm} suffix="nilai" error={fieldError("kkm")} />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="mt-5 space-y-6">
            <div>
              <p className="text-base text-muted">Periksa sekali lagi sebelum kuis dibuat.</p>
              <dl className="mt-3 divide-y divide-border rounded-xl border border-border">
                {summaryRows.map((row) => (
                  <div key={row.label} className="flex flex-col gap-0.5 px-4 py-3 sm:flex-row sm:justify-between sm:gap-6">
                    <dt className="text-base text-muted">{row.label}</dt>
                    <dd className="break-all text-base font-semibold text-foreground sm:text-right">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {submitError && (
              <p role="alert" className="rounded-md border border-danger-border bg-danger-subtle px-4 py-3 text-base text-danger-text">
                {submitError}
              </p>
            )}
          </div>
        )}

        {showErrors && !stepValid[step] && (
          <p role="alert" className="mt-6 text-base font-medium text-danger-text">
            Lengkapi dulu: {missingFields.join(", ")}. Isian yang perlu diperbaiki ditandai merah.
          </p>
        )}

        <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
          {step > 0 ? (
            <button type="button" onClick={() => goToStep(step - 1)} disabled={loading} className="btn-outline w-full sm:w-auto">
              Kembali
            </button>
          ) : (
            <Link href="/dashboard" className="btn-outline w-full sm:w-auto">
              Batal
            </Link>
          )}
          {step < STEPS.length - 1 ? (
            <button type="button" onClick={handleNext} className="btn-primary w-full sm:w-auto">
              Lanjut
            </button>
          ) : (
            <button type="button" onClick={handleGenerate} disabled={loading} className="btn-primary w-full sm:w-auto">
              {loading ? "Sedang membuat soal..." : "Buat kuis sekarang"}
            </button>
          )}
        </div>
      </section>

      {loading && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 p-4">
          <div role="status" aria-live="polite" className="w-full max-w-md overflow-hidden rounded-xl border border-border bg-card p-6 sm:p-8">
            <div className="h-1.5 rounded-sm bg-primary-tint">
              <div
                className="h-full rounded-sm bg-primary transition-[width] duration-500 ease-out motion-reduce:transition-none"
                style={{ width: `${(Math.min(loadingStep + (done ? 0 : 0.5), LOADING_STEPS.length) / LOADING_STEPS.length) * 100}%` }}
              />
            </div>
            <h2 className="mt-6 text-xl font-bold text-foreground">{done ? "Kuis berhasil dibuat" : "Sedang membuat kuis"}</h2>
            <p className="mt-1 text-base text-muted">
              {done ? "Membuka halaman kuis..." : "Biasanya kurang dari satu menit. Jangan tutup halaman ini."}
            </p>
            <ol className="mt-6 space-y-3">
              {LOADING_STEPS.map((label, index) => {
                const finished = done || index < loadingStep;
                const active = !done && index === loadingStep;
                return (
                  <li key={label} className="flex items-center gap-3 text-base">
                    <span
                      aria-hidden="true"
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-sm border-2 ${
                        finished ? "border-primary bg-primary text-white" : active ? "border-primary" : "border-field-border"
                      }`}
                    >
                      {finished && <IconCheck className="h-4 w-4" />}
                    </span>
                    <span className={finished || active ? "font-semibold text-foreground" : "text-muted"}>
                      {label}
                      <span className="sr-only">{finished ? ", selesai" : active ? ", sedang berjalan" : ""}</span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}

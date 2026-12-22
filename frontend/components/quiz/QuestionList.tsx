"use client";

import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { QuestionEditor } from "@/components/quiz/QuestionEditor";
import { QuestionFigure } from "@/components/quiz/QuestionFigure";
import { QUESTION_TYPE_LABELS } from "@/lib/quiz/labels";
import type { QuizSoal } from "@/lib/quiz/types";
import { readJson } from "@/lib/api/client";

interface QuestionListProps {
  quizId: string;
  soal: QuizSoal[];
  editable: boolean;
  onChange: (soal: QuizSoal[]) => void;
  onEditingChange?: (editing: boolean) => void;
}

interface QuestionItemProps {
  soal: QuizSoal;
  index: number;
  editable: boolean;
  onEdit: () => void;
  onDelete: () => void;
}

const optionLetter = (index: number) => String.fromCharCode(65 + index);

function AnswerLetter({ index, correct = false }: { index: number; correct?: boolean }) {
  return (
    <span
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${
        correct ? "bg-emerald-600" : "bg-primary"
      }`}
    >
      {optionLetter(index)}
    </span>
  );
}

function QuestionItem({ soal, index, editable, onEdit, onDelete }: QuestionItemProps) {
  const isPilgan = soal.tipe_soal === "pilihan_ganda";
  const correctIndex = soal.pilihan.findIndex((p) => p.is_benar);
  const correct = correctIndex >= 0 ? soal.pilihan[correctIndex] : null;

  return (
    <article className="rounded-xl border border-border bg-card p-5 sm:p-8 [&>:last-child]:mb-0">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-bold text-foreground">Soal {index + 1}.</h3>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <span className="rounded-full bg-primary-tint px-3 py-1 text-sm font-medium text-primary-strong">{soal.topik}</span>
          <span className="rounded-full bg-input px-3 py-1 text-sm font-medium text-muted">
            {QUESTION_TYPE_LABELS[soal.tipe_soal] ?? soal.tipe_soal}
          </span>
          {editable && (
            <>
              <button
                type="button"
                onClick={onEdit}
                aria-label={`Edit soal ${index + 1}`}
                className="focus-ring flex h-11 w-11 items-center justify-center rounded-md text-muted transition-colors hover:bg-input hover:text-foreground"
              >
                <Pencil className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onDelete}
                aria-label={`Hapus soal ${index + 1}`}
                className="focus-ring flex h-11 w-11 items-center justify-center rounded-md text-muted transition-colors hover:bg-danger-subtle hover:text-danger-strong"
              >
                <Trash2 className="h-5 w-5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </div>

      <p className="mb-6 whitespace-pre-line text-lg leading-relaxed text-foreground">{soal.teks_soal}</p>
      <QuestionFigure src={soal.gambar_url} className="mb-6" />

      {isPilgan && soal.pilihan.length > 0 && (
        <ul className="mb-6 space-y-3">
          {soal.pilihan.map((p, i) => (
            <li key={p.public_id} className="flex items-center gap-4 rounded-md border border-border bg-soft p-3">
              <AnswerLetter index={i} />
              <span className="min-w-0 break-words text-base text-foreground">{p.teks_pilihan}</span>
            </li>
          ))}
        </ul>
      )}

      {isPilgan && correct && (
        <div className="mb-6">
          <p className="mb-2 text-base text-muted">Jawaban benar</p>
          <div className="flex items-center gap-4 rounded-md border border-emerald-200 bg-emerald-50 px-5 py-3.5">
            <AnswerLetter index={correctIndex} correct />
            <span className="min-w-0 break-words font-semibold text-foreground">{correct.teks_pilihan}</span>
          </div>
        </div>
      )}

      {!isPilgan && soal.kunci_jawaban && (
        <div className="mb-6">
          <p className="mb-2 text-base text-muted">Jawaban benar</p>
          <div className="rounded-md border border-emerald-200 bg-emerald-50 px-5 py-3.5">
            <span className="font-semibold text-foreground">{soal.kunci_jawaban.jawaban_text}</span>
            {soal.kunci_jawaban.kata_kunci.length > 0 && (
              <p className="mt-1 text-sm text-emerald-800">Juga diterima: {soal.kunci_jawaban.kata_kunci.join(", ")}</p>
            )}
          </div>
        </div>
      )}

      {soal.penjelasan && (
        <div className="mb-6">
          <p className="mb-2 text-base text-muted">Penjelasan jawaban</p>
          <div className="rounded-md border border-emerald-200 bg-emerald-50 p-4">
            <p className="whitespace-pre-line text-base leading-relaxed text-emerald-800">{soal.penjelasan}</p>
          </div>
        </div>
      )}
    </article>
  );
}

export function QuestionList({ quizId, soal, editable, onChange, onEditingChange }: QuestionListProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ soal: QuizSoal; index: number } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const edit = (id: string | null) => {
    setEditingId(id);
    onEditingChange?.(id !== null);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError("");
    try {
      const res = await fetch(`/api/quiz/${quizId}/questions/${deleteTarget.soal.public_id}`, { method: "DELETE" });
      const data = await readJson(res);
      if (!res.ok) throw new Error(data.error);
      onChange(soal.filter((item) => item.soal_id !== deleteTarget.soal.soal_id));
      setDeleteTarget(null);
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Gagal menghapus soal");
    } finally {
      setDeleting(false);
    }
  };

  if (soal.length === 0) {
    return <p className="rounded-xl border border-border bg-card px-5 py-12 text-center text-base text-muted">Belum ada soal untuk kuis ini.</p>;
  }

  return (
    <>
      <div className="space-y-6">
        {soal.map((s, index) =>
          editingId === s.public_id ? (
            <QuestionEditor
              key={s.public_id}
              quizId={quizId}
              soal={s}
              index={index}
              topics={[...new Set(soal.map((item) => item.topik))]}
              onCancel={() => edit(null)}
              onSaved={(updated) => {
                onChange(soal.map((item) => (item.soal_id === updated.soal_id ? updated : item)));
                edit(null);
              }}
            />
          ) : (
            <QuestionItem
              key={s.public_id}
              soal={s}
              index={index}
              editable={editable && editingId === null}
              onEdit={() => edit(s.public_id)}
              onDelete={() => {
                setDeleteError("");
                setDeleteTarget({ soal: s, index });
              }}
            />
          ),
        )}
      </div>

      <ConfirmDialog
        open={deleteTarget !== null}
        title={`Hapus soal ${(deleteTarget?.index ?? 0) + 1}?`}
        description="Soal beserta pilihan, kunci, dan penjelasannya akan dihapus permanen. Nomor soal setelahnya akan bergeser. Tindakan ini tidak dapat dibatalkan."
        confirmLabel="Hapus"
        loadingLabel="Menghapus..."
        loading={deleting}
        error={deleteError}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}

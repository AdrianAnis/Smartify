"use client";

import { useState } from "react";
import { sampleQuizzes, type SampleQuestion } from "./content/contoh";
import { buttonClass } from "./ui";

type Role = "guru" | "siswa";

const ROLES: { value: Role; label: string }[] = [
  { value: "guru", label: "Lihat sebagai guru" },
  { value: "siswa", label: "Kerjakan sebagai siswa" },
];

const CHOICE_CLASS =
  "min-h-12 rounded-full border px-5 text-base font-semibold transition-colors aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-white border-slate-300 bg-white text-foreground hover:border-primary";

function optionClass(state: "idle" | "chosen" | "correct" | "wrong") {
  if (state === "correct") return "border-emerald-600 bg-emerald-50 text-foreground";
  if (state === "wrong") return "border-danger-strong bg-danger-subtle text-foreground";
  if (state === "chosen") return "border-primary bg-primary-tint text-foreground";
  return "border-slate-300 bg-white text-foreground";
}

interface QuestionCardProps {
  question: SampleQuestion;
  number: number;
  answer?: number;
  revealed: boolean;
  onAnswer?: (option: number) => void;
}

function QuestionCard({ question, number, answer, revealed, onAnswer }: QuestionCardProps) {
  return (
    <li className="rounded-[24px] border border-border bg-white p-5 sm:p-7">
      <fieldset>
        <legend className="w-full">
          <span className="flex flex-wrap justify-between gap-2 text-[0.9375rem]">
            <span className="font-semibold text-primary-strong">Soal {number}</span>
            <span>{question.topic}</span>
          </span>
          <span className="mt-2 block text-lg font-semibold leading-snug text-foreground">{question.text}</span>
        </legend>
        <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
          {question.options.map((option, index) => {
            const isCorrect = index === question.correct;
            const isChosen = index === answer;
            const state = revealed && isCorrect ? "correct" : revealed && isChosen ? "wrong" : isChosen ? "chosen" : "idle";
            const note = state === "correct" ? "Kunci" : state === "wrong" ? "Jawabanmu" : null;
            const body = (
              <>
                <span className="w-5 shrink-0 font-bold">{String.fromCharCode(65 + index)}</span>
                <span className="flex-1">{option}</span>
                {note && <span className="text-sm font-semibold">{note}</span>}
              </>
            );
            const className = `flex min-h-13 items-center gap-2 rounded-xl border px-4 py-3 text-base ${optionClass(state)}`;
            if (!onAnswer) {
              return (
                <p key={option} className={className}>
                  {body}
                </p>
              );
            }
            return (
              <label
                key={option}
                className={`${className} ${revealed ? "" : "cursor-pointer hover:border-primary"} has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring`}
              >
                <input
                  type="radio"
                  name={`soal-${number}`}
                  checked={isChosen}
                  disabled={revealed}
                  onChange={() => onAnswer(index)}
                  className="sr-only"
                />
                {body}
              </label>
            );
          })}
        </div>
      </fieldset>
      {revealed && (
        <p className="mt-5 rounded-xl bg-soft px-5 py-4 text-base">
          <span className="font-semibold text-foreground">Penjelasan. </span>
          {question.explanation}
        </p>
      )}
    </li>
  );
}

export function SampleDemo() {
  const [quizIndex, setQuizIndex] = useState(0);
  const [role, setRole] = useState<Role>("guru");
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const quiz = sampleQuizzes[quizIndex];
  const total = quiz.questions.length;
  const answered = Object.keys(answers).length;
  const correct = quiz.questions.filter((question, index) => answers[index] === question.correct).length;

  const restart = () => {
    setAnswers({});
    setSubmitted(false);
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[18rem_1fr] lg:gap-12">
      <div className="lg:sticky lg:top-28 lg:self-start">
        <p id="pilih-materi" className="font-semibold text-foreground">
          Pilih contoh materi
        </p>
        <div role="group" aria-labelledby="pilih-materi" className="mt-3 flex flex-wrap gap-2.5 lg:flex-col">
          {sampleQuizzes.map((item, index) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={index === quizIndex}
              className={CHOICE_CLASS}
              onClick={() => {
                setQuizIndex(index);
                restart();
              }}
            >
              {item.subject}
            </button>
          ))}
        </div>
        <p id="pilih-peran" className="mt-7 font-semibold text-foreground">
          Pilih tampilan
        </p>
        <div role="group" aria-labelledby="pilih-peran" className="mt-3 flex flex-wrap gap-2.5 lg:flex-col">
          {ROLES.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={role === value}
              className={CHOICE_CLASS}
              onClick={() => {
                setRole(value);
                restart();
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="min-w-0">
        <h2 className="text-[clamp(1.75rem,3vw,2.25rem)]">{quiz.title}</h2>
        <p className="mt-2 text-base">
          Contoh data dari {quiz.source}, {total} soal.{" "}
          {role === "guru" ? "Kunci dan penjelasan hanya terlihat oleh guru." : "Jawab semua soal, lalu lihat nilainya."}
        </p>
        <ol className="mt-6 grid gap-4">
          {quiz.questions.map((question, index) => (
            <QuestionCard
              key={question.text}
              question={question}
              number={index + 1}
              answer={role === "siswa" ? answers[index] : undefined}
              revealed={role === "guru" || submitted}
              onAnswer={role === "siswa" ? (option) => setAnswers({ ...answers, [index]: option }) : undefined}
            />
          ))}
        </ol>
        {role === "siswa" && (
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
            {submitted ? (
              <button type="button" className={buttonClass({ variant: "ghost" })} onClick={restart}>
                Ulangi dari awal
              </button>
            ) : (
              <button
                type="button"
                className={buttonClass({})}
                disabled={answered < total}
                onClick={() => setSubmitted(true)}
              >
                Kumpulkan jawaban
              </button>
            )}
            <p role="status" className="text-base">
              {submitted ? (
                <span className="font-semibold text-foreground">
                  {correct} dari {total} benar. Penjelasan ada di bawah tiap soal.
                </span>
              ) : (
                `${answered} dari ${total} soal terjawab`
              )}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

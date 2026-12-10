import "server-only";
import { supabaseServer } from "@/lib/supabase/server";
import type { AiUsage } from "@/lib/ai/provider";
import { getPeriodEnd, type ActiveSubscription } from "./plans";

export interface PeriodUsage {
  generations: number;
  questions: number;
}

export async function getPeriodUsage(userId: number, periodStartedAt: Date): Promise<PeriodUsage> {
  const { data, error } = await supabaseServer
    .from("generation_logs")
    .select("total_soal")
    .eq("user_id", userId)
    .gte("created_at", periodStartedAt.toISOString());

  if (error) {
    console.error("getPeriodUsage error:", error);
    throw new Error("Gagal memeriksa kuota generate");
  }

  const rows = data ?? [];
  return {
    generations: rows.length,
    questions: rows.reduce((sum, row) => sum + (row.total_soal || 0), 0),
  };
}

interface GenerationReservation {
  allowed: boolean;
  used: number;
  reservationId: number | null;
}

async function reserveGeneration(
  userId: number,
  totalSoal: number,
  periodStartedAt: Date,
  maxGenerations: number,
): Promise<GenerationReservation> {
  const { data, error } = await supabaseServer.rpc("reserve_generation_period", {
    p_user_id: userId,
    p_total_soal: totalSoal,
    p_period_start: periodStartedAt.toISOString(),
    p_max_generations: maxGenerations,
  });

  const row = Array.isArray(data) ? data[0] : null;
  if (error || !row) {
    console.error("reserveGeneration error:", error);
    throw new Error("Gagal memeriksa kuota generate");
  }

  return { allowed: row.allowed, used: row.used, reservationId: row.reservation_id };
}

async function releaseGeneration(reservationId: number) {
  const { error } = await supabaseServer.from("generation_logs").delete().eq("log_id", reservationId);
  if (error) console.error("releaseGeneration error:", error);
}

async function recordGenerationUsage(
  reservationId: number,
  usage: { model: string; promptTokens: number; completionTokens: number },
) {
  const { error } = await supabaseServer
    .from("generation_logs")
    .update({
      model: usage.model,
      prompt_tokens: usage.promptTokens,
      completion_tokens: usage.completionTokens,
    })
    .eq("log_id", reservationId);
  if (error) console.error("recordGenerationUsage error:", error);
}

export class QuotaLimitError extends Error {}

export async function runWithGenerationQuota<T>(
  userId: number,
  totalSoal: number,
  subscription: ActiveSubscription,
  task: () => Promise<{ result: T; usage: AiUsage }>,
): Promise<T> {
  const { plan, periodStartedAt } = subscription;
  if (plan.generatePerPeriod === null) {
    throw new QuotaLimitError("Batas paket Enterprise belum dikonfigurasi. Hubungi tim Smartify.");
  }

  const reservation = await reserveGeneration(userId, totalSoal, periodStartedAt, plan.generatePerPeriod);
  if (!reservation.allowed) {
    throw new QuotaLimitError(
      `Kuota generate paket ${plan.name} habis: ${reservation.used} dari ${plan.generatePerPeriod} generate pada periode ini. Periode berakhir ${getPeriodEnd(periodStartedAt).toLocaleDateString("id-ID")}.`,
    );
  }

  try {
    const { result, usage } = await task();
    if (reservation.reservationId) await recordGenerationUsage(reservation.reservationId, usage);
    return result;
  } catch (error) {
    if (reservation.reservationId) await releaseGeneration(reservation.reservationId);
    throw error;
  }
}

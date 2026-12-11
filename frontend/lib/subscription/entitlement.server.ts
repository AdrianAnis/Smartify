import "server-only";
import { supabaseServer } from "@/lib/supabase/server";
import { pickActiveEntitlement, type Entitlement } from "./entitlement";

export async function getActiveEntitlement(userId: number, now: Date = new Date()): Promise<Entitlement | null> {
  const { data, error } = await supabaseServer
    .from("subscription_periods")
    .select("plan_code, starts_at, ends_at")
    .eq("user_id", userId)
    .gt("ends_at", now.toISOString())
    .order("ends_at", { ascending: false });
  if (error) throw new Error("Gagal membaca periode paket");
  return pickActiveEntitlement(data ?? [], now);
}

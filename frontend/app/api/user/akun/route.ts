import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { getUserFromRequest } from "@/lib/auth/auth-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) return NextResponse.json({ error: "Belum masuk" }, { status: 401 });

    const { data, error } = await supabaseServer
      .from("users")
      .select("google_id, password_hash")
      .eq("user_id", user.user_id)
      .maybeSingle();
    if (error || !data) throw error ?? new Error("Akun tidak ditemukan");

    return NextResponse.json({
      googleTerhubung: Boolean(data.google_id),
      punyaPassword: Boolean(data.password_hash),
    });
  } catch (error) {
    console.error("Load account access error:", error);
    return NextResponse.json({ error: "Info akun belum bisa dimuat" }, { status: 500 });
  }
}

import { SignJWT, jwtVerify } from "jose";
import type { NextRequest } from "next/server";
import { supabaseServer } from "../supabase/server";
import { getActiveEntitlement } from "../subscription/entitlement.server";

export const AUTH_COOKIE = "auth_token";

const SESSION_DAYS = 1;

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET belum diatur");
  }
  return new TextEncoder().encode(secret);
}

export async function createSession(user: { user_id: number; email: string; role: string }) {
  const days = SESSION_DAYS;

  const token = await new SignJWT({
    userId: user.user_id,
    email: user.email,
    role: user.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${days}d`)
    .sign(getJwtSecret());

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + days);

  await supabaseServer
    .from("user_sessions")
    .delete()
    .eq("user_id", user.user_id)
    .lt("expires_at", new Date().toISOString());

  const { error } = await supabaseServer.from("user_sessions").insert({
    user_id: user.user_id,
    token,
    expires_at: expiresAt.toISOString(),
  });
  if (error) {
    console.error("Create session error:", error);
    throw new Error("Gagal membuat sesi login");
  }

  return { token, maxAge: days * 24 * 60 * 60 };
}

export interface GoogleProfile {
  googleId: string;
  email: string;
  nama: string;
  avatarUrl: string | null;
}

const GOOGLE_USER_COLUMNS = "user_id, email, nama, role, tipe_akun, avatar_url, google_id";
const ADMIN_ACCOUNT_TYPE = "admin_smartify";

export class AdminAccountError extends Error {}

function rejectAdminAccount<T extends { tipe_akun: string }>(user: T): T {
  if (user.tipe_akun === ADMIN_ACCOUNT_TYPE) throw new AdminAccountError();
  return user;
}

export async function findOrCreateGoogleUser(profile: GoogleProfile) {
  const email = profile.email.trim().toLowerCase();

  const { data: byGoogleId } = await supabaseServer
    .from("users")
    .select(GOOGLE_USER_COLUMNS)
    .eq("google_id", profile.googleId)
    .maybeSingle();
  if (byGoogleId) return rejectAdminAccount(byGoogleId);

  const { data: byEmail } = await supabaseServer
    .from("users")
    .select(GOOGLE_USER_COLUMNS)
    .eq("email", email)
    .maybeSingle();

  if (byEmail) {
    rejectAdminAccount(byEmail);
    const { data: linked, error } = await supabaseServer
      .from("users")
      .update({
        google_id: profile.googleId,
        avatar_url: byEmail.avatar_url ?? profile.avatarUrl,
      })
      .eq("user_id", byEmail.user_id)
      .select(GOOGLE_USER_COLUMNS)
      .single();
    if (error) {
      console.error("Link Google account error:", error);
      throw new Error("Gagal menghubungkan akun Google");
    }
    return linked;
  }

  const { data: created, error } = await supabaseServer
    .from("users")
    .insert({
      email,
      nama: profile.nama || email.split("@")[0],
      role: "guru",
      password_hash: null,
      google_id: profile.googleId,
      avatar_url: profile.avatarUrl,
    })
    .select(GOOGLE_USER_COLUMNS)
    .single();

  if (error) {
    if (error.code === "23505") {
      for (const [column, value] of [
        ["google_id", profile.googleId],
        ["email", email],
      ]) {
        const { data: existing } = await supabaseServer
          .from("users")
          .select(GOOGLE_USER_COLUMNS)
          .eq(column, value)
          .maybeSingle();
        if (existing) return rejectAdminAccount(existing);
      }
    }
    console.error("Create Google user error:", error);
    throw new Error("Gagal membuat akun dari Google");
  }

  await supabaseServer.from("temporary_registrations").delete().eq("email", email);
  await supabaseServer.from("email_verifications").delete().eq("email", email);

  return created;
}

export interface SessionUser {
  user_id: number;
  email: string;
  nama: string;
  role: string;
  avatar_url: string | null;
  subscription_status: string;
  expired_at: string | null;
  period_started_at: string | null;
}

export async function getUserFromToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    const userId = Number(payload.userId);
    if (!userId) return null;

    const { data: session } = await supabaseServer
      .from("user_sessions")
      .select("users(user_id, email, nama, role, avatar_url, subscription_status, expired_at, period_started_at)")
      .eq("token", token)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();

    const user = session?.users as unknown as SessionUser | null | undefined;
    if (!user || user.user_id !== userId) return null;

    const entitlement = await getActiveEntitlement(user.user_id);
    return {
      ...user,
      subscription_status: entitlement?.subscriptionStatus ?? "free",
      expired_at: entitlement?.expiredAt ?? null,
      period_started_at: entitlement?.periodStartedAt ?? null,
    };
  } catch {
    return null;
  }
}

export async function getUserFromRequest(request: NextRequest) {
  const token = request.cookies.get(AUTH_COOKIE)?.value;
  if (!token) return null;
  return getUserFromToken(token);
}

export async function getClaimedUserId(request: NextRequest): Promise<number | null> {
  const token = request.cookies.get(AUTH_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    return Number(payload.userId) || null;
  } catch {
    return null;
  }
}

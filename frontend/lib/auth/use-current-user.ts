"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { readJson } from "@/lib/api/client";

export interface CurrentUser {
  user_id: number;
  email: string;
  nama: string;
  role: string;
  avatar_url?: string | null;
  subscription_status?: string;
  expired_at?: string;
}

const USER_CHANGED_EVENT = "smartify-user-changed";

export function notifyUserChanged() {
  window.dispatchEvent(new Event(USER_CHANGED_EVENT));
}

export function useCurrentUser() {
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const res = await fetch("/api/auth/me");
        if (res.status === 401) {
          router.replace("/auth/login");
          return;
        }
        if (res.ok) {
          const data = await readJson(res);
          setUser(data.user);
        }
      } catch (err) {
        console.error("Load user error:", err);
      }
    };
    void loadUser();
    window.addEventListener(USER_CHANGED_EVENT, loadUser);
    return () => window.removeEventListener(USER_CHANGED_EVENT, loadUser);
  }, [router]);

  return user;
}

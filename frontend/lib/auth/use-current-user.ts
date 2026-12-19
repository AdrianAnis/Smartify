"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export interface CurrentUser {
  user_id: number;
  email: string;
  nama: string;
  role: string;
  subscription_status?: string;
  expired_at?: string;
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
          const data = await res.json();
          setUser(data.user);
        }
      } catch (err) {
        console.error("Load user error:", err);
      }
    };
    void loadUser();
  }, [router]);

  return user;
}

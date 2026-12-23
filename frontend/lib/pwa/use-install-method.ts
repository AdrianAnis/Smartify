"use client";

import { useSyncExternalStore } from "react";
import { useMediaQuery } from "@/lib/hooks/use-media-query";
import { hasInstallPrompt, subscribeInstallState } from "@/lib/pwa/install-prompt";
import { isIosDevice } from "@/lib/pwa/platform";

export type InstallMethod = "prompt" | "ios";

const subscribeNever = () => () => {};

export function useInstallMethod(): InstallMethod | null {
  const installed = useMediaQuery("(display-mode: standalone)");
  const canPrompt = useSyncExternalStore(subscribeInstallState, hasInstallPrompt, () => false);
  const ios = useSyncExternalStore(
    subscribeNever,
    () => isIosDevice(navigator.userAgent, navigator.maxTouchPoints),
    () => false,
  );

  if (installed) return null;
  if (canPrompt) return "prompt";
  return ios ? "ios" : null;
}

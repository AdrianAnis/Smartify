"use client";

import { useSyncExternalStore } from "react";
import { InstallDialog } from "@/components/pwa/InstallDialog";
import { useLocalStorageBoolean } from "@/lib/hooks/use-local-storage-boolean";
import { INSTALLED_STORAGE_KEY, dismissOverlay, isOverlayDismissed, subscribeInstallState } from "@/lib/pwa/install-prompt";
import { useInstallMethod } from "@/lib/pwa/use-install-method";

export function InstallOverlay() {
  const method = useInstallMethod();
  const dismissed = useSyncExternalStore(subscribeInstallState, isOverlayDismissed, () => true);
  const [installed] = useLocalStorageBoolean(INSTALLED_STORAGE_KEY);

  if (!method || dismissed || installed) return null;

  return <InstallDialog open method={method} onClose={dismissOverlay} />;
}

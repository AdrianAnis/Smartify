import { writeLocalStorage } from "@/lib/hooks/use-local-storage-boolean";

export const INSTALLED_STORAGE_KEY = "smartify-app-installed";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<unknown>;
}

let promptEvent: InstallPromptEvent | null = null;
let overlayDismissed = false;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

function setPromptEvent(event: InstallPromptEvent | null) {
  promptEvent = event;
  notify();
}

export function markInstalled() {
  writeLocalStorage(INSTALLED_STORAGE_KEY, "1");
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    setPromptEvent(event as InstallPromptEvent);
  });
  window.addEventListener("appinstalled", () => {
    markInstalled();
    setPromptEvent(null);
  });
}

export function subscribeInstallState(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function hasInstallPrompt() {
  return promptEvent !== null;
}

export function isOverlayDismissed() {
  return overlayDismissed;
}

export function dismissOverlay() {
  overlayDismissed = true;
  notify();
}

export async function showInstallPrompt() {
  const event = promptEvent;
  if (!event) return;
  setPromptEvent(null);
  await event.prompt();
}

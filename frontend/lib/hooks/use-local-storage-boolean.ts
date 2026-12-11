"use client";

import { useCallback, useSyncExternalStore } from "react";

const CHANGE_EVENT = "smartify-local-storage";

export function subscribeLocalStorage(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

export function readLocalStorage(key: string) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeLocalStorage(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    return;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function useLocalStorageBoolean(key: string): [boolean, (value: boolean) => void] {
  const value = useSyncExternalStore(
    subscribeLocalStorage,
    () => readLocalStorage(key) === "1",
    () => false,
  );

  const setValue = useCallback((next: boolean) => writeLocalStorage(key, next ? "1" : "0"), [key]);

  return [value, setValue];
}

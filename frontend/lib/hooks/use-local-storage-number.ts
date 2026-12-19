"use client";

import { useCallback, useSyncExternalStore } from "react";
import { readLocalStorage, subscribeLocalStorage, writeLocalStorage } from "./use-local-storage-boolean";

export function useLocalStorageNumber(
  key: string,
  fallback: number,
  min: number,
  max: number,
): [number, (value: number) => void] {
  const value = useSyncExternalStore(
    subscribeLocalStorage,
    () => {
      const parsed = Number(readLocalStorage(key));
      return Number.isFinite(parsed) && parsed >= min && parsed <= max ? parsed : fallback;
    },
    () => fallback,
  );

  const setValue = useCallback((next: number) => writeLocalStorage(key, String(Math.round(next))), [key]);

  return [value, setValue];
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { errorMessage, requestJson } from "./client";

export type ResourceState<T> = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; data: T };

export function useResource<T>(url: string, fallback: string, postBody?: string) {
  const [state, setState] = useState<ResourceState<T>>({ status: "loading" });
  const [reloadKey, setReloadKey] = useState(0);
  const latarBelakang = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const init: RequestInit =
      postBody === undefined
        ? { cache: "no-store" }
        : { method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" }, body: postBody };
    requestJson<T>(url, init, fallback)
      .then((data) => {
        if (!cancelled) setState({ status: "ready", data });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const pertahankan = latarBelakang.current;
        setState((prev) => (pertahankan && prev.status === "ready" ? prev : { status: "error", message: errorMessage(err, fallback) }));
      })
      .finally(() => {
        if (!cancelled) latarBelakang.current = false;
      });
    return () => {
      cancelled = true;
    };
  }, [url, fallback, postBody, reloadKey]);

  const retry = useCallback(() => {
    latarBelakang.current = false;
    setState({ status: "loading" });
    setReloadKey((key) => key + 1);
  }, []);

  const refresh = useCallback(() => {
    latarBelakang.current = true;
    setReloadKey((key) => key + 1);
  }, []);

  const setData = useCallback((data: T) => setState({ status: "ready", data }), []);

  return { state, retry, refresh, setData };
}

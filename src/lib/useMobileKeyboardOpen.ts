"use client";

import { useSyncExternalStore } from "react";

function subscribe(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const vv = window.visualViewport;
  window.addEventListener("resize", callback);
  vv?.addEventListener("resize", callback);
  vv?.addEventListener("scroll", callback);
  return () => {
    window.removeEventListener("resize", callback);
    vv?.removeEventListener("resize", callback);
    vv?.removeEventListener("scroll", callback);
  };
}

function getSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  const vv = window.visualViewport;
  if (!vv) return false;
  return window.innerWidth < 768 && window.innerHeight - vv.height > 140;
}

function getServerSnapshot(): boolean {
  return false;
}

/**
 * Detecta en mobile si el teclado virtual está abierto comparando
 * la altura del layout con `visualViewport.height`.
 */
export function useMobileKeyboardOpen(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

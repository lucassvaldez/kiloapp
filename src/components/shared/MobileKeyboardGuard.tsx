"use client";

import { useEffect } from "react";

const IGNORED_INPUT_TYPES = new Set([
  "checkbox",
  "radio",
  "button",
  "submit",
  "reset",
  "range",
  "file",
  "color",
  "hidden",
]);

function isTextEntryElement(el: EventTarget | null): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false;
  if (el.tagName === "TEXTAREA" || el.tagName === "SELECT") return true;
  if (el.tagName === "INPUT") {
    const type = (el as HTMLInputElement).type?.toLowerCase() ?? "text";
    return !IGNORED_INPUT_TYPES.has(type);
  }
  return false;
}

/**
 * Re-centra automáticamente cualquier campo enfocado en dispositivos móviles/táctiles
 * cuando se abre el teclado virtual, evitando que quede tapado por el teclado o barras fijas.
 */
export function MobileKeyboardGuard() {
  useEffect(() => {
    let activeCleanup: (() => void) | null = null;

    const handleFocusIn = (event: FocusEvent) => {
      const target = event.target;
      if (!isTextEntryElement(target)) return;

      const isMobileOrTouch =
        window.innerWidth < 768 ||
        window.matchMedia("(pointer: coarse)").matches;
      if (!isMobileOrTouch) return;

      activeCleanup?.();

      const centerTarget = () => {
        if (document.activeElement !== target) return;
        target.scrollIntoView({
          behavior: "smooth",
          block: "center",
          inline: "nearest",
        });
      };

      const delayTimer = window.setTimeout(centerTarget, 220);
      const vv = window.visualViewport;
      const handleViewportResize = () => {
        centerTarget();
      };
      vv?.addEventListener("resize", handleViewportResize, { once: true });

      const cleanupTimer = window.setTimeout(() => {
        vv?.removeEventListener("resize", handleViewportResize);
      }, 650);

      activeCleanup = () => {
        window.clearTimeout(delayTimer);
        window.clearTimeout(cleanupTimer);
        vv?.removeEventListener("resize", handleViewportResize);
      };
    };

    document.addEventListener("focusin", handleFocusIn);
    return () => {
      document.removeEventListener("focusin", handleFocusIn);
      activeCleanup?.();
    };
  }, []);

  return null;
}

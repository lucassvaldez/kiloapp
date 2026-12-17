"use client";

import React from "react";

interface PortalHeaderProps {
  initials?: string;
  eyebrow: string;
  title: string;
  primaryBadge?: {
    label: string;
    icon?: React.ComponentType<{ className?: string }>;
  };
  accentBadge?: string;
  onAvatarClick?: () => void;
  rightSlot?: React.ReactNode;
  className?: string;
}

/**
 * Encabezado compartido para Alumno, Entrenador y Super Admin.
 * Muestra saludo protagonista en 2 líneas limpias sin duplicar la imagen de perfil.
 */
export function PortalHeader({
  eyebrow,
  title,
  rightSlot,
  className = "",
}: PortalHeaderProps) {
  return (
    <header
      className={`flex items-center gap-3 ${
        rightSlot ? "justify-between" : "justify-center text-center"
      } ${className}`}
    >
      <div className={rightSlot ? "min-w-0" : "min-w-0 text-center"}>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#85928E]">
          {eyebrow}
        </p>
        <h1 className="truncate text-[28px] font-extrabold leading-tight tracking-tight text-white sm:text-3xl">
          {title}
        </h1>
      </div>

      {rightSlot}
    </header>
  );
}

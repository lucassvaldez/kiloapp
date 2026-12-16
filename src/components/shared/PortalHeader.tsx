"use client";

import React from "react";

interface PortalHeaderProps {
  initials: string;
  eyebrow: string;
  title: string;
  primaryBadge: {
    label: string;
    icon?: React.ComponentType<{ className?: string }>;
  };
  accentBadge: string;
  onAvatarClick?: () => void;
  rightSlot?: React.ReactNode;
  className?: string;
}

/**
 * Encabezado compartido para Alumno, Entrenador y Super Admin.
 * Mantiene la misma jerarquía visual limpia en 2 niveles: identidad + contexto en cápsulas.
 */
export function PortalHeader({
  initials,
  eyebrow,
  title,
  primaryBadge,
  accentBadge,
  onAvatarClick,
  rightSlot,
  className = "",
}: PortalHeaderProps) {
  const PrimaryIcon = primaryBadge.icon;

  const avatarContent = (
    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#C8F542]/50 bg-[#151815] text-sm font-extrabold text-[#C8F542] shadow-[0_0_20px_rgba(200,245,66,0.12)] transition-colors hover:border-[#C8F542]">
      {initials}
    </span>
  );

  return (
    <header className={`space-y-3 ${className}`}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {onAvatarClick ? (
            <button
              type="button"
              onClick={onAvatarClick}
              aria-label="Ir a Mi Perfil"
              className="shrink-0 rounded-full"
            >
              {avatarContent}
            </button>
          ) : (
            avatarContent
          )}

          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9CA39B]">
              {eyebrow}
            </p>
            <h1 className="truncate text-2xl font-extrabold leading-tight tracking-tight text-white">
              {title}
            </h1>
          </div>
        </div>

        {rightSlot}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-white/[0.08] bg-[#151815] px-3 py-1 text-[11px] font-medium text-[#D0D5CE]">
          {PrimaryIcon && <PrimaryIcon className="h-3 w-3 text-[#9CA39B]" />}
          {primaryBadge.label}
        </span>
        <span className="inline-flex items-center whitespace-nowrap rounded-full border border-[#C8F542]/30 bg-[#C8F542]/10 px-3 py-1 text-[11px] font-bold text-[#C8F542]">
          {accentBadge}
        </span>
      </div>
    </header>
  );
}

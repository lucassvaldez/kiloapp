"use client";

import React from "react";

export interface FloatingBottomNavItem {
  key: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  variant?: "default" | "danger";
}

interface FloatingBottomNavProps {
  items: FloatingBottomNavItem[];
  activeKey: string;
  onSelect: (key: string) => void;
  ariaLabel: string;
  mobileOnly?: boolean;
}

/**
 * Barra de navegación flotante compartida para Alumno, Entrenador y Super Admin.
 * Mantiene altura fija grande (72px) y botones uniformes sin importar la cantidad de ítems.
 */
export function FloatingBottomNav({
  items,
  activeKey,
  onSelect,
  ariaLabel,
  mobileOnly = false,
}: FloatingBottomNavProps) {
  return (
    <nav
      aria-label={ariaLabel}
      className={`fixed bottom-3 left-1/2 z-40 h-[72px] w-[calc(100%-1.5rem)] max-w-[440px] -translate-x-1/2 rounded-full border border-white/10 bg-[#1E2424]/95 p-1.5 shadow-[0_14px_40px_rgba(0,0,0,0.85)] backdrop-blur-xl ${
        mobileOnly ? "lg:hidden" : ""
      }`}
    >
      <div
        className="grid h-full gap-1"
        style={{
          gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))`,
        }}
      >
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeKey === item.key;

          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelect(item.key)}
              className={`flex h-full w-full flex-col items-center justify-center gap-1 rounded-full px-1 text-[11px] font-bold leading-none transition-all ${
                isActive
                  ? "bg-[#C8F542] text-[#0A0C0A] shadow-sm"
                  : item.variant === "danger"
                    ? "text-[#ACB7B4] hover:text-red-400"
                    : "text-[#ACB7B4] hover:text-white"
              }`}
            >
              <Icon
                className={`h-5 w-5 shrink-0 ${
                  isActive ? "stroke-[2.5]" : "stroke-[2]"
                }`}
              />
              <span className="max-w-full truncate">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

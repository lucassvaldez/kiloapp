"use client";

import React, { useEffect, useState } from "react";
import { Dumbbell, LogOut, Menu, X } from "lucide-react";

export interface PortalNavItem {
  key: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string | number;
  variant?: "default" | "danger";
}

interface PortalNavDrawerProps {
  brandLabel: string;
  sectionLabel: string;
  userInitials: string;
  userName: string;
  userSubtitle: string;
  items: PortalNavItem[];
  activeKey: string;
  onSelect: (key: string) => void;
  onProfileClick?: () => void;
  onLogout?: () => void;
  mobileOnly?: boolean;
}

/**
 * Barra superior compacta + menú lateral hamburguesa animado.
 * Reemplaza el navbar inferior flotante para verse consistente en cualquier navegador.
 */
export function PortalNavDrawer({
  brandLabel,
  sectionLabel,
  userInitials,
  userName,
  userSubtitle,
  items,
  activeKey,
  onSelect,
  onProfileClick,
  onLogout,
  mobileOnly = false,
}: PortalNavDrawerProps) {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const handleSelectItem = (key: string) => {
    setIsOpen(false);
    onSelect(key);
  };

  const visibilityClass = mobileOnly ? "lg:hidden" : "";

  return (
    <>
      <div
        className={`sticky top-0 z-30 grid h-[88px] grid-cols-[44px_1fr_44px] items-center gap-2 bg-[#1E2424]/95 px-4 backdrop-blur-xl ${visibilityClass}`}
      >
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-label={isOpen ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={isOpen}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/[0.12] bg-[#272F2F] text-white shadow-[0_4px_14px_rgba(0,0,0,0.28)] transition-all hover:border-[#C8F542]/50 hover:text-[#C8F542] active:scale-95"
        >
          {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>

        <div className="flex min-w-0 items-center justify-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#C8F542] text-[#0A0C0A] shadow-[0_4px_14px_rgba(200,245,66,0.3)]">
            <Dumbbell className="h-5 w-5 stroke-[2.5]" />
          </span>
          <div className="flex min-w-0 flex-col items-start leading-tight">
            <span className="truncate text-base font-extrabold tracking-tight text-white">
              {brandLabel}
            </span>
            <span className="truncate text-[11px] font-bold text-[#C8F542]">
              {sectionLabel}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (onProfileClick) {
              onProfileClick();
            } else {
              setIsOpen(true);
            }
          }}
          aria-label={onProfileClick ? "Ir a mi perfil" : "Abrir menú"}
          className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#C8F542]/45 bg-[#272F2F] text-xs font-extrabold text-[#C8F542] shadow-[0_4px_14px_rgba(0,0,0,0.28)] transition-all hover:border-[#C8F542] active:scale-95"
        >
          {userInitials}
          <span
            aria-hidden="true"
            className="absolute -right-0.5 top-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#1E2424] bg-[#C8F542]"
          />
        </button>
      </div>

      {/* Backdrop difuminado */}
      <div
        aria-hidden={!isOpen}
        onClick={() => setIsOpen(false)}
        className={`fixed inset-0 z-50 bg-black/70 backdrop-blur-sm transition-opacity duration-300 ${visibilityClass} ${
          isOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        }`}
      />

      {/* Drawer lateral izquierdo */}
      <aside
        aria-label={`Menú de ${brandLabel}`}
        aria-hidden={!isOpen}
        className={`fixed left-0 top-0 z-50 flex h-full w-[min(84vw,320px)] flex-col justify-between border-r border-white/[0.12] bg-[#141919] p-5 shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${visibilityClass} ${
          isOpen ? "translate-x-0" : "-translate-x-full pointer-events-none"
        }`}
      >
        <div className="space-y-5">
          {/* Cabecera con perfil y botón cerrar */}
          <div className="flex items-center justify-between gap-3 border-b border-white/[0.12] pb-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#C8F542]/50 bg-[#1E2424] text-xs font-extrabold text-[#C8F542]">
                {userInitials}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-white">
                  {userName}
                </p>
                <p className="truncate text-[11px] font-medium text-[#ACB7B4]">
                  {userSubtitle}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Cerrar menú"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#1E2424] text-[#ACB7B4] transition-colors hover:text-white active:scale-95"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Lista de navegación */}
          <nav className="space-y-1.5">
            {items.map((item) => {
              const Icon = item.icon;
              const isActive = activeKey === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleSelectItem(item.key)}
                  tabIndex={isOpen ? 0 : -1}
                  className={`flex h-12 w-full items-center justify-between rounded-2xl px-4 text-sm font-bold transition-all active:scale-[0.98] ${
                    isActive
                      ? "bg-[#C8F542] text-[#0A0C0A] shadow-[0_6px_20px_rgba(200,245,66,0.22)]"
                      : item.variant === "danger"
                        ? "text-red-400 hover:bg-red-500/10"
                        : "text-[#D0D5CE] hover:bg-[#1E2424] hover:text-white"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? "stroke-[2.5]" : "stroke-[2]"
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>

                  {item.badge !== undefined && (
                    <span
                      className={`tabular-nums rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        isActive
                          ? "bg-[#0A0C0A]/15 text-[#0A0C0A]"
                          : "bg-[#1E2424] text-[#ACB7B4]"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {onLogout && (
          <div className="border-t border-white/[0.12] pt-4">
            <button
              type="button"
              tabIndex={isOpen ? 0 : -1}
              onClick={() => {
                setIsOpen(false);
                onLogout();
              }}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-white/[0.12] bg-[#1E2424] text-xs font-bold text-[#ACB7B4] transition-colors hover:border-red-500/30 hover:text-red-300 active:scale-[0.98]"
            >
              <LogOut className="h-4 w-4" />
              Cerrar sesión
            </button>
          </div>
        )}
      </aside>
    </>
  );
}

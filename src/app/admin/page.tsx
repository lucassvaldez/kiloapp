"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Database,
  Eye,
  EyeOff,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { AdminDashboardTab } from "@/components/admin/AdminDashboardTab";
import { AdminGlobalLibraryTab } from "@/components/admin/AdminGlobalLibraryTab";
import { PortalNavDrawer } from "@/components/shared/PortalNavDrawer";
import { PortalHeader } from "@/components/shared/PortalHeader";

type AdminSection = "dashboard" | "library";

export default function AdminPortalPage() {
  const router = useRouter();
  const {
    trainers,
    exercises,
    currentRole,
    isHydrated,
    setRole,
    loginWithCredentials,
  } = useApp();
  const [activeSection, setActiveSection] = useState<AdminSection>("dashboard");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const activeTrainersCount = useMemo(
    () => trainers.filter((t) => t.status === "active").length,
    [trainers]
  );

  const globalExercisesCount = useMemo(
    () => exercises.filter((e) => e.scope === "global").length,
    [exercises]
  );

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (adminPassword.trim().length < 4) {
      setAuthError("Ingresá una contraseña de al menos 4 caracteres.");
      return;
    }
    const result = loginWithCredentials(adminEmail);
    if (!result.ok || result.role !== "super_admin") {
      setAuthError(
        "Credenciales inválidas para Super Admin. Probá con admin@kiloapp.fit."
      );
      return;
    }
  };

  if (!isHydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0A0C0A] text-sm text-[#ACB7B4]">
        Cargando consola Super Admin...
      </div>
    );
  }

  if (currentRole !== "super_admin") {
    return (
      <div className="flex min-h-screen flex-col bg-[#1E2424] text-[#F7F9F5]">
        <header className="mx-auto flex min-h-[88px] w-full max-w-md items-center justify-between px-4 py-4">
          <Link
            href="/"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/[0.12] bg-[#272F2F] px-3.5 text-xs font-bold text-white shadow-[0_4px_14px_rgba(0,0,0,0.28)] transition-colors hover:border-[#C8F542]/50 hover:text-[#C8F542]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Inicio
          </Link>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#C8F542] px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#0A0C0A] shadow-[0_4px_12px_rgba(200,245,66,0.3)]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Consola Privada
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center rounded-t-[36px] bg-[#0B0D0B] p-6 text-[#F7F9F5] shadow-[0_-10px_32px_rgba(10,12,10,0.14)] sm:my-auto sm:flex-initial sm:rounded-[34px] sm:p-8 sm:shadow-2xl">
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Acceso Super Admin
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-[#ACB7B4]">
            Ingresá con las credenciales de administración para gestionar
            entrenadores y la biblioteca base global.
          </p>

          <form onSubmit={handleAdminLogin} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="admin-email"
                className="block text-xs font-medium text-[#ACB7B4]"
              >
                Correo de administrador
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#85928E]" />
                <input
                  id="admin-email"
                  type="email"
                  value={adminEmail}
                  onChange={(e) => {
                    setAdminEmail(e.target.value);
                    if (authError) setAuthError(null);
                  }}
                  placeholder="admin@kiloapp.fit"
                  className="w-full rounded-2xl border border-white/[0.12] bg-[#0A0C0A] py-3.5 pl-11 pr-4 text-sm text-white placeholder-[#525852] outline-none transition-colors focus:border-[#C8F542]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-password"
                className="block text-xs font-medium text-[#ACB7B4]"
              >
                Contraseña
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#85928E]" />
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  value={adminPassword}
                  onChange={(e) => {
                    setAdminPassword(e.target.value);
                    if (authError) setAuthError(null);
                  }}
                  placeholder="••••••••"
                  className="w-full rounded-2xl border border-white/[0.12] bg-[#0A0C0A] py-3.5 pl-11 pr-12 text-sm text-white placeholder-[#525852] outline-none transition-colors focus:border-[#C8F542]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-[#85928E] hover:text-white"
                  aria-label={
                    showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                  }
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {authError && (
              <p className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
                {authError}
              </p>
            )}

            <button
              type="submit"
              className="group flex h-14 w-full items-center justify-between rounded-full bg-[#C8F542] pl-6 pr-2 text-sm font-bold text-[#0A0C0A] shadow-[0_8px_28px_rgba(200,245,66,0.22)] transition-all hover:bg-[#B7E632]"
            >
              <span>Entrar al Panel Admin</span>
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0A0C0A] text-[#C8F542] transition-transform group-hover:translate-x-0.5">
                <ArrowRight className="h-4 w-4" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAdminEmail("admin@kiloapp.fit");
                setAdminPassword("admin2026");
                setAuthError(null);
              }}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-white/[0.12] bg-[#0A0C0A] px-4 py-2.5 text-xs font-semibold text-[#F7F9F5] transition-colors hover:border-[#C8F542]/60 hover:text-[#C8F542]"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#C8F542]" />
              Autocompletar admin demo (admin@kiloapp.fit)
            </button>
          </form>
        </main>
      </div>
    );
  }

  const navItems: {
    key: AdminSection;
    label: string;
    shortLabel: string;
    badge: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      key: "dashboard",
      label: "Dashboard y Entrenadores",
      shortLabel: "Entrenadores",
      badge: `${activeTrainersCount}/${trainers.length}`,
      icon: LayoutDashboard,
    },
    {
      key: "library",
      label: "Biblioteca Base Global",
      shortLabel: "Biblioteca",
      badge: String(globalExercisesCount),
      icon: Database,
    },
  ];

  return (
    <div className="min-h-screen bg-[#1E2424] text-[#F7F9F5] lg:flex">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-68 lg:shrink-0 lg:flex-col lg:justify-between lg:border-r lg:border-white/[0.08] lg:bg-[#1E2424] lg:p-5">
        <div>
          <div className="flex items-center gap-3 px-2 pb-6">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#C8F542] text-[#0A0C0A] shadow-[0_4px_12px_rgba(200,245,66,0.3)]">
              <ShieldCheck className="h-5 w-5 stroke-[2.5]" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-extrabold tracking-tight text-white">
                KiloApp Admin
              </p>
              <p className="truncate text-xs font-semibold text-[#C8F542]">
                Control Multi-Entrenador
              </p>
            </div>
          </div>

          <nav className="space-y-1.5" aria-label="Menú Super Admin">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isSelected = activeSection === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveSection(item.key)}
                  className={`flex w-full items-center justify-between rounded-full px-4 py-2.5 text-sm font-bold transition-all ${
                    isSelected
                      ? "bg-[#C8F542] text-[#0A0C0A] shadow-[0_6px_18px_rgba(200,245,66,0.28)]"
                      : "text-[#ACB7B4] hover:bg-[#272F2F] hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span
                    className={`tabular-nums rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      isSelected
                        ? "bg-[#0A0C0A]/15 text-[#0A0C0A]"
                        : "bg-[#272F2F] text-[#ACB7B4]"
                    }`}
                  >
                    {item.badge}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 border-t border-white/[0.1] pt-4">
          <div className="flex items-center gap-3 rounded-[22px] border border-white/[0.08] bg-[#272F2F] p-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#C8F542] text-xs font-extrabold text-[#0A0C0A]">
              SA
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-white">
                Super Admin
              </p>
              <p className="truncate text-[11px] text-[#ACB7B4]">
                admin@kiloapp.fit
              </p>
            </div>
          </div>

          <Link
            href="/"
            onClick={() => setRole(null)}
            className="flex w-full items-center justify-center gap-2 rounded-full border border-white/[0.1] bg-[#272F2F] py-2.5 text-xs font-semibold text-[#ACB7B4] transition-colors hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            Cerrar sesión
          </Link>
        </div>
      </aside>

      {/* Columna Principal */}
      <div className="flex flex-1 flex-col">
        <PortalNavDrawer
          mobileOnly
          brandLabel="KiloApp Admin"
          sectionLabel={
            navItems.find((item) => item.key === activeSection)?.shortLabel ??
            "Entrenadores"
          }
          userInitials="SA"
          userName="Super Admin"
          userSubtitle="admin@kiloapp.fit"
          items={navItems}
          activeKey={activeSection}
          onSelect={(key) => setActiveSection(key as AdminSection)}
          onLogout={() => {
            setRole(null);
            router.push("/");
          }}
        />

        <main className="flex-1 rounded-t-[36px] bg-[#0B0D0B] px-4 pb-16 pt-6 text-[#F7F9F5] shadow-[0_-10px_32px_rgba(10,12,10,0.14)] sm:px-6 lg:my-3 lg:mr-3 lg:rounded-[34px] lg:px-8 lg:py-8">
          <div className="mx-auto max-w-6xl">
            <PortalHeader
              className="mb-6 border-b border-white/[0.06] pb-5 lg:hidden"
              initials="SA"
              eyebrow="KiloApp Admin"
              title="Super Admin"
              primaryBadge={{
                label: "Control Multi-Entrenador",
                icon: ShieldCheck,
              }}
              accentBadge={`${activeTrainersCount}/${trainers.length} Activos`}
            />
            <div key={activeSection} className="animate-kilo-fade-up">
              {activeSection === "dashboard" ? (
                <AdminDashboardTab
                  onOpenLibrary={() => setActiveSection("library")}
                />
              ) : (
                <AdminGlobalLibraryTab />
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

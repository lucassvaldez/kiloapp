"use client";

import React, { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronUp,
  Dumbbell,
  LogIn,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  UserCheck,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { UserRole } from "@/types";

export function DemoRoleSwitcher() {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const {
    students,
    activeStudent,
    activeTrainer,
    setRole,
    setActiveStudentId,
    resetDemoData,
  } = useApp();

  const currentLabel = (() => {
    if (pathname.startsWith("/admin")) return "Demo · Super Admin";
    if (pathname.startsWith("/trainer")) return "Demo · Entrenador";
    if (pathname.startsWith("/student"))
      return `Demo · Alumno (${activeStudent?.name.split(" ")[0] ?? "Alumno"})`;
    return "Demo · Login";
  })();

  const navigateTo = (path: string, role: UserRole | null) => {
    setRole(role);
    setIsOpen(false);
    router.push(path);
  };

  const positionClass = (() => {
    if (
      pathname.startsWith("/student/workout") ||
      pathname.startsWith("/student/routine")
    ) {
      return "bottom-24 right-3";
    }
    if (pathname.startsWith("/student")) return "bottom-24 right-3";
    if (pathname.startsWith("/trainer") || pathname.startsWith("/admin")) {
      return "bottom-24 right-3 lg:bottom-4 lg:right-4";
    }
    return "bottom-4 right-4";
  })();

  return (
    <div
      className={`fixed ${positionClass} z-50 flex flex-col items-end gap-2`}
    >
      {isOpen && (
        <div className="w-72 max-w-[calc(100vw-1.5rem)] rounded-[24px] border border-white/10 bg-[#151815]/95 p-3.5 shadow-2xl backdrop-blur-xl">
          <div className="mb-2.5 flex items-center justify-between border-b border-white/[0.08] pb-2.5">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#C8F542]">
                Selector Rápido MVP
              </p>
              <p className="text-[11px] text-[#9CA39B]">
                Navegá sin trabas entre vistas
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded-full p-1.5 text-[#9CA39B] transition-colors hover:bg-[#1D211D] hover:text-white"
              aria-label="Cerrar selector de roles"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => navigateTo("/", null)}
              className={`flex w-full items-center justify-between rounded-2xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                pathname === "/"
                  ? "bg-[#C8F542] text-[#0A0C0A]"
                  : "bg-[#1D211D]/80 text-[#F7F9F5] hover:bg-[#1D211D]"
              }`}
            >
              <span className="flex items-center gap-2">
                <LogIn className="h-3.5 w-3.5" />
                Login / Registro Entrenador
              </span>
              <span className="text-[10px] opacity-70">/</span>
            </button>

            <button
              type="button"
              onClick={() => navigateTo("/admin", "super_admin")}
              className={`flex w-full items-center justify-between rounded-2xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                pathname.startsWith("/admin")
                  ? "bg-[#C8F542] text-[#0A0C0A]"
                  : "bg-[#1D211D]/80 text-[#F7F9F5] hover:bg-[#1D211D]"
              }`}
            >
              <span className="flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5" />
                Vista Super Admin
              </span>
              <span className="text-[10px] opacity-70">/admin</span>
            </button>

            <button
              type="button"
              onClick={() => navigateTo("/trainer", "trainer")}
              className={`flex w-full items-center justify-between rounded-2xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                pathname.startsWith("/trainer")
                  ? "bg-[#C8F542] text-[#0A0C0A]"
                  : "bg-[#1D211D]/80 text-[#F7F9F5] hover:bg-[#1D211D]"
              }`}
            >
              <span className="flex items-center gap-2">
                <Dumbbell className="h-3.5 w-3.5" />
                <span className="truncate">
                  Entrenador · {activeTrainer?.name ?? "Ernesto Escobar"}
                </span>
              </span>
              <span className="text-[10px] opacity-70">/trainer</span>
            </button>

            <div
              className={`rounded-2xl border p-2.5 transition-colors ${
                pathname.startsWith("/student")
                  ? "border-[#C8F542]/45 bg-[#C8F542]/10"
                  : "border-white/[0.08] bg-[#1D211D]/50"
              }`}
            >
              <button
                type="button"
                onClick={() => navigateTo("/student", "student")}
                className="flex w-full items-center justify-between text-left text-xs font-semibold text-[#F7F9F5] hover:text-[#C8F542]"
              >
                <span className="flex items-center gap-2">
                  <Smartphone className="h-3.5 w-3.5 text-[#C8F542]" />
                  Vista Alumno (Mobile-First)
                </span>
                <span className="text-[10px] text-[#9CA39B]">/student</span>
              </button>

              <div className="mt-2 flex flex-wrap gap-1.5">
                {students.map((student) => {
                  const selected = activeStudent?.id === student.id;
                  return (
                    <button
                      key={student.id}
                      type="button"
                      onClick={() => {
                        setActiveStudentId(student.id);
                        setRole("student");
                        setIsOpen(false);
                        router.push("/student");
                      }}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        selected
                          ? "bg-[#C8F542] text-[#0A0C0A]"
                          : "bg-[#0A0C0A] text-[#9CA39B] hover:text-white"
                      }`}
                    >
                      <UserCheck className="h-3 w-3" />
                      {student.name.split(" ")[0]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-3 border-t border-white/[0.08] pt-2.5">
            <button
              type="button"
              onClick={() => {
                resetDemoData();
                setIsOpen(false);
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-full border border-white/[0.08] bg-[#0A0C0A] px-3 py-2 text-[11px] font-semibold text-[#9CA39B] transition-colors hover:text-white"
            >
              <RotateCcw className="h-3 w-3" />
              Reiniciar datos demo locales
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-2 rounded-full border border-white/10 bg-[#151815]/95 px-3.5 py-2 text-xs font-semibold text-[#F7F9F5] shadow-lg backdrop-blur-xl transition-all hover:border-[#C8F542]/60 hover:bg-[#1D211D]"
      >
        <span className="h-2 w-2 rounded-full bg-[#C8F542] shadow-[0_0_8px_#C8F542]" />
        <span>{currentLabel}</span>
        <ChevronUp
          className={`h-3.5 w-3.5 text-[#9CA39B] transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>
    </div>
  );
}

"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ClipboardList,
  Dumbbell,
  LogOut,
  PlaySquare,
  User,
  Users,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { TrainerStudentsTab } from "@/components/trainer/TrainerStudentsTab";
import { TrainerStudentDetail } from "@/components/trainer/TrainerStudentDetail";
import { TrainerExerciseLibraryTab } from "@/components/trainer/TrainerExerciseLibraryTab";
import { TrainerRoutineBuilderTab } from "@/components/trainer/TrainerRoutineBuilderTab";
import { TrainerProfileTab } from "@/components/trainer/TrainerProfileTab";
import { FloatingBottomNav } from "@/components/shared/FloatingBottomNav";
import { PortalHeader } from "@/components/shared/PortalHeader";

type TrainerSection = "students" | "routines" | "exercises" | "profile";

export default function TrainerPortalPage() {
  const router = useRouter();
  const { activeTrainer, students, exercises, setRole } = useApp();
  const trainerFirstName = activeTrainer?.name.split(" ")[0] ?? "Ernesto";

  const trainerStudents = useMemo(
    () => students.filter((s) => s.trainerId === activeTrainer?.id),
    [students, activeTrainer]
  );

  const [activeSection, setActiveSection] =
    useState<TrainerSection>("students");
  const [inspectedStudentId, setInspectedStudentId] = useState<string | null>(
    null
  );
  const [builderStudentId, setBuilderStudentId] = useState<string>(
    () => trainerStudents[0]?.id ?? "student-1"
  );

  const activeCount = useMemo(
    () => trainerStudents.filter((s) => s.status === "active").length,
    [trainerStudents]
  );

  const visibleExercisesCount = useMemo(
    () =>
      exercises.filter(
        (ex) =>
          ex.scope === "global" ||
          ex.createdByTrainerId === activeTrainer?.id ||
          ex.createdByTrainerId === "trainer-1"
      ).length,
    [exercises, activeTrainer]
  );

  const openRoutineForStudent = (studentId: string) => {
    setBuilderStudentId(studentId);
    setInspectedStudentId(null);
    setActiveSection("routines");
  };

  const navItems: {
    key: TrainerSection;
    label: string;
    shortLabel: string;
    badge?: number;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      key: "students",
      label: "Mis Alumnos",
      shortLabel: "Alumnos",
      badge: activeCount,
      icon: Users,
    },
    {
      key: "routines",
      label: "Constructor de Rutinas",
      shortLabel: "Rutinas",
      icon: ClipboardList,
    },
    {
      key: "exercises",
      label: "Biblioteca de Ejercicios",
      shortLabel: "Biblioteca",
      badge: visibleExercisesCount,
      icon: PlaySquare,
    },
    {
      key: "profile",
      label: "Mi Perfil",
      shortLabel: "Perfil",
      icon: User,
    },
  ];

  return (
    <div className="min-h-screen bg-[#0A0C0A] text-[#F7F9F5] lg:flex">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-68 lg:shrink-0 lg:flex-col lg:justify-between lg:border-r lg:border-white/[0.08] lg:bg-[#0F120F] lg:p-5">
        <div>
          <div className="flex items-center gap-3 px-2 pb-6">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#C8F542] text-[#0A0C0A]">
              <Dumbbell className="h-5 w-5 stroke-[2.5]" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-extrabold tracking-tight text-white">
                KiloApp Coach
              </p>
              <p className="truncate text-xs font-semibold text-[#C8F542]">
                {activeTrainer?.studioName ?? "Kilo Performance Lab"}
              </p>
            </div>
          </div>

          <nav className="space-y-1.5" aria-label="Menú del entrenador">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isSelected = activeSection === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setActiveSection(item.key);
                    if (item.key !== "students") {
                      setInspectedStudentId(null);
                    }
                  }}
                  className={`flex w-full items-center justify-between rounded-full px-4 py-2.5 text-sm font-bold transition-colors ${
                    isSelected
                      ? "bg-[#C8F542] text-[#0A0C0A]"
                      : "text-[#9CA39B] hover:bg-[#151815] hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`tabular-nums rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        isSelected
                          ? "bg-[#0A0C0A]/15 text-[#0A0C0A]"
                          : "bg-[#151815] text-[#9CA39B]"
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

        {/* Perfil del Entrenador + Salida */}
        <div className="space-y-3 border-t border-white/[0.08] pt-4">
          <div className="flex items-center gap-3 rounded-[22px] border border-white/[0.08] bg-[#151815] p-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#C8F542]/15 text-xs font-bold text-[#C8F542]">
              {activeTrainer?.avatarInitials ?? "EE"}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-white">
                {activeTrainer?.name ?? "Ernesto Escobar"}
              </p>
              <p className="truncate text-[11px] text-[#9CA39B]">
                {activeTrainer?.specialty ?? "Fuerza e Hipertrofia"}
              </p>
            </div>
          </div>

          <Link
            href="/"
            onClick={() => setRole(null)}
            className="flex w-full items-center justify-center gap-2 rounded-full border border-white/[0.08] bg-[#151815] py-2.5 text-xs font-semibold text-[#9CA39B] transition-colors hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            Cerrar sesión
          </Link>
        </div>
      </aside>

      {/* Columna Principal */}
      <div className="flex-1 pb-32 lg:pb-16">
        {/* Contenido Principal */}
        <main className="mx-auto max-w-6xl px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
          {activeSection !== "profile" && (
            <PortalHeader
              className="mb-6 border-b border-white/[0.06] pb-5 lg:hidden"
              initials={activeTrainer?.avatarInitials ?? "EE"}
              eyebrow="KiloApp Coach"
              title={`Hola, ${trainerFirstName}`}
              primaryBadge={{
                label: activeTrainer?.studioName ?? "KiloApp",
                icon: Dumbbell,
              }}
              accentBadge={
                activeTrainer?.specialty ?? "Entrenamiento Personalizado"
              }
              onAvatarClick={() => setActiveSection("profile")}
              rightSlot={
                <button
                  type="button"
                  onClick={() => setActiveSection("profile")}
                  aria-label="Abrir mi perfil"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-[#151815] text-[#9CA39B] transition-colors hover:border-[#C8F542]/50 hover:text-[#C8F542]"
                >
                  <User className="h-4 w-4" />
                </button>
              }
            />
          )}
          {activeSection === "students" &&
            (inspectedStudentId ? (
              <TrainerStudentDetail
                studentId={inspectedStudentId}
                onBack={() => setInspectedStudentId(null)}
                onEditRoutine={openRoutineForStudent}
              />
            ) : (
              <TrainerStudentsTab
                onSelectStudent={(id) => setInspectedStudentId(id)}
                onEditRoutine={openRoutineForStudent}
              />
            ))}

          {activeSection === "routines" && (
            <TrainerRoutineBuilderTab
              selectedStudentId={builderStudentId}
              onSelectStudentId={setBuilderStudentId}
            />
          )}

          {activeSection === "exercises" && <TrainerExerciseLibraryTab />}

          {activeSection === "profile" && <TrainerProfileTab />}
        </main>

        {/* Floating Capsule Bottom Nav Móvil / Tablet */}
        <FloatingBottomNav
          mobileOnly
          ariaLabel="Navegación móvil del entrenador"
          items={[
            ...navItems.map((item) => ({
              key: item.key,
              label: item.shortLabel,
              icon: item.icon,
            })),
            {
              key: "logout",
              label: "Salir",
              icon: LogOut,
              variant: "danger",
            },
          ]}
          activeKey={activeSection}
          onSelect={(key) => {
            if (key === "logout") {
              setRole(null);
              router.push("/");
              return;
            }
            const nextKey = key as TrainerSection;
            setActiveSection(nextKey);
            if (nextKey !== "students") {
              setInspectedStudentId(null);
            }
          }}
        />
      </div>
    </div>
  );
}

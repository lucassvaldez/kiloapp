"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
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
import { PortalNavDrawer } from "@/components/shared/PortalNavDrawer";
import { PortalHeader } from "@/components/shared/PortalHeader";

type TrainerSection = "students" | "routines" | "exercises" | "profile";

const VALID_SECTIONS: TrainerSection[] = [
  "students",
  "routines",
  "exercises",
  "profile",
];

function parseSectionParam(raw: string | null): TrainerSection | null {
  if (!raw) return null;
  return VALID_SECTIONS.includes(raw as TrainerSection)
    ? (raw as TrainerSection)
    : null;
}

function TrainerPortalInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { activeTrainer, students, exercises, setRole } = useApp();
  const trainerFirstName = activeTrainer?.name.split(" ")[0] ?? "Ernesto";

  const trainerStudents = useMemo(
    () => students.filter((s) => s.trainerId === activeTrainer?.id),
    [students, activeTrainer]
  );

  const [activeSection, setActiveSection] = useState<TrainerSection>(
    () => parseSectionParam(searchParams.get("section")) ?? "students"
  );
  const [inspectedStudentId, setInspectedStudentId] = useState<string | null>(
    null
  );
  const [builderStudentId, setBuilderStudentId] = useState<string>(
    () => searchParams.get("student") || (trainerStudents[0]?.id ?? "student-1")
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
    <div className="min-h-screen bg-[#1E2424] text-[#F7F9F5] lg:flex">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-68 lg:shrink-0 lg:flex-col lg:justify-between lg:border-r lg:border-white/[0.08] lg:bg-[#1E2424] lg:p-5">
        <div>
          <div className="flex items-center gap-3 px-2 pb-6">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#C8F542] text-[#0A0C0A] shadow-[0_4px_12px_rgba(200,245,66,0.3)]">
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
                  className={`flex w-full items-center justify-between rounded-full px-4 py-2.5 text-sm font-bold transition-all ${
                    isSelected
                      ? "bg-[#C8F542] text-[#0A0C0A] shadow-[0_6px_18px_rgba(200,245,66,0.28)]"
                      : "text-[#ACB7B4] hover:bg-[#272F2F] hover:text-white"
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
                          : "bg-[#272F2F] text-[#ACB7B4]"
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
        <div className="space-y-3 border-t border-white/[0.1] pt-4">
          <div className="flex items-center gap-3 rounded-[22px] border border-white/[0.08] bg-[#272F2F] p-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#C8F542] text-xs font-extrabold text-[#0A0C0A]">
              {activeTrainer?.avatarInitials ?? "EE"}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-white">
                {activeTrainer?.name ?? "Ernesto Escobar"}
              </p>
              <p className="truncate text-[11px] text-[#ACB7B4]">
                {activeTrainer?.specialty ?? "Fuerza e Hipertrofia"}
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
          brandLabel="KiloApp Coach"
          sectionLabel={
            navItems.find((item) => item.key === activeSection)?.label ??
            "Mis Alumnos"
          }
          userInitials={activeTrainer?.avatarInitials ?? "EE"}
          userName={activeTrainer?.name ?? "Ernesto Escobar"}
          userSubtitle={activeTrainer?.studioName ?? "Kilo Performance Lab"}
          items={navItems}
          activeKey={activeSection}
          onSelect={(key) => {
            const nextKey = key as TrainerSection;
            setActiveSection(nextKey);
            if (nextKey !== "students") {
              setInspectedStudentId(null);
            }
          }}
          onProfileClick={() => setActiveSection("profile")}
          onLogout={() => {
            setRole(null);
            router.push("/");
          }}
        />

        {/* Contenido Principal: hoja oscura redondeada sobre fondo claro */}
        <main className="flex-1 rounded-t-[36px] bg-[#0B0D0B] px-4 pb-16 pt-6 text-[#F7F9F5] shadow-[0_-10px_32px_rgba(10,12,10,0.14)] sm:px-6 lg:my-3 lg:mr-3 lg:rounded-[34px] lg:px-8 lg:py-8">
          <div className="mx-auto max-w-6xl">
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
            />
          )}
          <div key={activeSection} className="animate-kilo-fade-up">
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
                selectedStudentId={
                  trainerStudents.some((s) => s.id === builderStudentId)
                    ? builderStudentId
                    : (trainerStudents[0]?.id ?? "")
                }
                onSelectStudentId={setBuilderStudentId}
              />
            )}

            {activeSection === "exercises" && <TrainerExerciseLibraryTab />}

            {activeSection === "profile" && <TrainerProfileTab />}
          </div>
          </div>
        </main>
      </div>
    </div>
  );
}

export default function TrainerPortalPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0A0C0A] px-4 py-6">
          <div className="mx-auto max-w-6xl space-y-4">
            <div className="h-14 animate-pulse rounded-2xl bg-[#1E2424]" />
            <div className="h-44 animate-pulse rounded-[28px] bg-[#1E2424]" />
          </div>
        </div>
      }
    >
      <TrainerPortalInner />
    </Suspense>
  );
}

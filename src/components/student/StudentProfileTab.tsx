"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AtSign,
  Award,
  Check,
  Dumbbell,
  Globe,
  LogOut,
  Mail,
  Pencil,
  Phone,
  ShieldCheck,
  Video,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import {
  calculateSessionVolume,
  getSortedStudentSessions,
  getStudentPersonalRecords,
} from "@/lib/workoutStats";
import { ExperienceLevel } from "@/types";
import { StudentRegistrationInfo } from "@/components/shared/StudentRegistrationInfo";

export function StudentProfileTab() {
  const {
    activeStudent,
    trainers,
    workoutSessions,
    exercises,
    setRole,
    updateStudentProfile,
  } = useApp();

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const [editName, setEditName] = useState("");
  const [editAge, setEditAge] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editLevel, setEditLevel] = useState<ExperienceLevel>("Principiante");
  const [editGoal, setEditGoal] = useState("");
  const [editHealthNotes, setEditHealthNotes] = useState("");
  const [editError, setEditError] = useState<string | null>(null);

  const coach = useMemo(
    () => trainers.find((t) => t.id === activeStudent?.trainerId),
    [trainers, activeStudent]
  );

  const sessions = useMemo(
    () =>
      activeStudent
        ? getSortedStudentSessions(workoutSessions, activeStudent.id)
        : [],
    [workoutSessions, activeStudent]
  );

  const prs = useMemo(
    () =>
      activeStudent
        ? getStudentPersonalRecords(workoutSessions, activeStudent.id, exercises)
        : [],
    [workoutSessions, activeStudent, exercises]
  );

  const totalVolume = useMemo(
    () => sessions.reduce((acc, s) => acc + calculateSessionVolume(s), 0),
    [sessions]
  );

  if (!activeStudent) return null;

  const openEditModal = () => {
    setEditName(activeStudent.name === "Nuevo Alumno" ? "" : activeStudent.name);
    setEditAge(activeStudent.age ? String(activeStudent.age) : "");
    setEditPhone(activeStudent.phone ?? "");
    setEditEmail(activeStudent.email ?? "");
    setEditLevel(activeStudent.experienceLevel ?? "Principiante");
    setEditGoal(activeStudent.goal ?? "");
    setEditHealthNotes(activeStudent.healthNotes ?? "");
    setEditError(null);
    setIsEditOpen(true);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setEditError(null);

    const trimmedName = editName.trim();
    const trimmedPhone = editPhone.trim();
    const trimmedAge = editAge.trim();

    if (!trimmedName) {
      setEditError("Ingresá tu nombre completo.");
      return;
    }

    let parsedAge: number | undefined;
    if (trimmedAge) {
      const n = Number(trimmedAge);
      if (!Number.isFinite(n) || n < 12 || n > 99) {
        setEditError("Ingresá una edad válida entre 12 y 99 años.");
        return;
      }
      parsedAge = Math.round(n);
    }

    if (!trimmedPhone) {
      setEditError("Ingresá un teléfono o WhatsApp de contacto.");
      return;
    }

    updateStudentProfile(activeStudent.id, {
      name: trimmedName,
      age: parsedAge,
      phone: trimmedPhone,
      email: editEmail.trim() || undefined,
      experienceLevel: editLevel,
      goal: editGoal.trim() || undefined,
      healthNotes: editHealthNotes.trim() || undefined,
    });

    setIsEditOpen(false);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  return (
    <div className="space-y-4">
      <header className="rounded-[28px] border border-white/[0.12] bg-[#1E2424] p-6 text-center">
        {savedNotice && (
          <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#C8F542]/40 bg-[#C8F542]/15 px-3 py-1 text-[11px] font-bold text-[#C8F542]">
            <Check className="h-3.5 w-3.5" />
            ¡Datos guardados!
          </div>
        )}
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#C8F542] text-xl font-extrabold text-[#0A0C0A]">
          {activeStudent.avatarInitials}
        </div>
        <h1 className="mt-3 text-xl font-extrabold text-white">
          {activeStudent.name}
        </h1>
        <p className="mt-0.5 text-xs font-bold text-[#C8F542]">
          {activeStudent.experienceLevel || "Nivel sin especificar"}
        </p>

        <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-[#0A0C0A] px-3.5 py-1.5 text-xs">
          <span className="text-[#85928E]">Código acceso:</span>
          <span className="font-mono font-bold text-white">
            {activeStudent.inviteCode}
          </span>
        </div>
      </header>

      <StudentRegistrationInfo
        student={activeStudent}
        title="Mis Datos de Registro"
        footer={
          <button
            type="button"
            onClick={openEditModal}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#C8F542] text-sm font-extrabold text-[#0A0C0A] shadow-[0_6px_20px_rgba(200,245,66,0.22)] transition-colors hover:bg-[#B7E632] active:scale-[0.98]"
          >
            <Pencil className="h-4 w-4" />
            Editar mis datos
          </button>
        }
      />

      <section className="grid grid-cols-3 gap-2.5">
        <div className="rounded-[22px] border border-white/[0.12] bg-[#1E2424] p-3.5 text-center">
          <Dumbbell className="mx-auto h-4 w-4 text-[#C8F542]" />
          <p className="tabular-nums mt-1.5 text-lg font-extrabold text-white">
            {sessions.length}
          </p>
          <p className="text-[11px] text-[#ACB7B4]">Sesiones</p>
        </div>
        <div className="rounded-[22px] border border-white/[0.12] bg-[#1E2424] p-3.5 text-center">
          <Award className="mx-auto h-4 w-4 text-[#C8F542]" />
          <p className="tabular-nums mt-1.5 text-lg font-extrabold text-white">
            {prs.length}
          </p>
          <p className="text-[11px] text-[#ACB7B4]">PRs</p>
        </div>
        <div className="rounded-[22px] border border-white/[0.12] bg-[#1E2424] p-3.5 text-center">
          <ShieldCheck className="mx-auto h-4 w-4 text-[#C8F542]" />
          <p className="tabular-nums mt-1.5 text-base font-extrabold text-[#C8F542]">
            {totalVolume.toLocaleString("es-AR")}
          </p>
          <p className="text-[11px] text-[#ACB7B4]">kg movidos</p>
        </div>
      </section>

      {coach && (() => {
        const coachContacts = [
          coach.phone
            ? {
                label: "Teléfono / WhatsApp",
                value: coach.phone,
                isTabular: true,
                icon: Phone,
              }
            : null,
          {
            label: "Correo profesional",
            value: coach.email,
            isTabular: false,
            icon: Mail,
          },
        ].filter(Boolean) as {
          label: string;
          value: string;
          isTabular: boolean;
          icon: React.ComponentType<{ className?: string }>;
        }[];

        const coachSocials = [
          coach.instagram
            ? { label: "Instagram", value: coach.instagram, icon: AtSign }
            : null,
          coach.tiktok
            ? { label: "TikTok", value: coach.tiktok, icon: AtSign }
            : null,
          coach.youtube
            ? { label: "YouTube", value: coach.youtube, icon: Video }
            : null,
          coach.website
            ? { label: "Sitio Web", value: coach.website, icon: Globe }
            : null,
        ].filter(Boolean) as {
          label: string;
          value: string;
          icon: React.ComponentType<{ className?: string }>;
        }[];

        return (
          <section className="space-y-3 rounded-[24px] border border-white/[0.12] bg-[#1E2424] p-4 sm:p-5">
            {/* Encabezado consistente con StudentRegistrationInfo */}
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#C8F542]">
                Tu Coach
              </p>
              <h2 className="mt-0.5 text-base font-extrabold tracking-tight text-white">
                Entrenador Asignado
              </h2>
            </div>

            {/* Bloque 1: Identidad, Especialidad y Bio integrados */}
            <div className="rounded-2xl border border-white/[0.06] bg-[#0A0C0A] p-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#C8F542]/50 bg-[#1E2424] text-sm font-extrabold text-[#C8F542] shadow-[0_0_20px_rgba(200,245,66,0.12)]">
                  {coach.avatarInitials}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-1.5">
                    <p className="truncate text-base font-extrabold text-white">
                      {coach.name}
                    </p>
                    {coach.age && (
                      <span className="tabular-nums text-xs font-semibold text-[#85928E]">
                        · {coach.age} años
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs text-[#ACB7B4]">
                    {coach.studioName}
                  </p>
                  <span className="mt-1.5 inline-block rounded-full bg-[#C8F542]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#C8F542]">
                    {coach.specialty}
                  </span>
                </div>
              </div>

              {coach.bio && (
                <p className="mt-3.5 border-t border-white/[0.06] pt-3 text-xs leading-relaxed text-[#D0D5CE]">
                  {coach.bio}
                </p>
              )}
            </div>

            {/* Bloque 2: Contacto Directo con etiquetas y medallones */}
            <div className="divide-y divide-white/[0.06] rounded-2xl border border-white/[0.06] bg-[#0A0C0A]">
              {coachContacts.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="flex items-center gap-3 px-3.5 py-2.5"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1E2424] text-[#C8F542]">
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#85928E]">
                        {item.label}
                      </p>
                      <p
                        className={`truncate text-sm font-semibold text-white ${
                          item.isTabular ? "tabular-nums" : ""
                        }`}
                      >
                        {item.value}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bloque 3: Redes Sociales en grilla simétrica */}
            {coachSocials.length > 0 && (
              <div className="space-y-2">
                <p className="px-1 text-[10px] font-bold uppercase tracking-wider text-[#85928E]">
                  Redes Sociales
                </p>
                <div
                  className={`grid gap-2 ${
                    coachSocials.length >= 2 ? "grid-cols-2" : "grid-cols-1"
                  }`}
                >
                  {coachSocials.map((soc) => {
                    const Icon = soc.icon;
                    return (
                      <div
                        key={soc.label}
                        className="rounded-2xl border border-white/[0.06] bg-[#0A0C0A] px-3 py-2.5"
                      >
                        <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#85928E]">
                          <Icon className="h-3 w-3 shrink-0 text-[#C8F542]" />
                          <span>{soc.label}</span>
                        </div>
                        <p className="mt-1 truncate text-xs font-bold text-white">
                          {soc.value}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        );
      })()}

      <Link
        href="/"
        onClick={() => setRole(null)}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-full border border-white/[0.12] bg-[#1E2424] text-sm font-bold text-[#F7F9F5] transition-colors hover:border-red-500/40 hover:text-red-300"
      >
        <LogOut className="h-4 w-4" />
        Cerrar sesión / Ir al Login
      </Link>

      {/* Modal Editar Información del Alumno */}
      {isEditOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="animate-kilo-fade-up max-h-[88vh] w-full max-w-md overflow-y-auto rounded-[28px] border border-white/[0.12] bg-[#1E2424] p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.12] pb-3.5">
              <div>
                <h2 className="text-lg font-extrabold text-white">
                  Editar mi información
                </h2>
                <p className="text-xs text-[#ACB7B4]">
                  Tu entrenador verá estos datos actualizados al instante.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsEditOpen(false)}
                aria-label="Cerrar modal"
                className="rounded-full p-1.5 text-[#ACB7B4] hover:bg-[#272F2F] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="mt-4 space-y-3">
              <div className="grid grid-cols-3 gap-2.5">
                <div className="col-span-2 space-y-1">
                  <label
                    htmlFor="profile-edit-name"
                    className="block text-xs font-medium text-[#ACB7B4]"
                  >
                    Nombre completo *
                  </label>
                  <input
                    id="profile-edit-name"
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="Ej: Lucas Valdez"
                    className="w-full rounded-2xl border border-white/[0.12] bg-[#0A0C0A] px-3.5 py-2.5 text-sm text-white placeholder-[#525852] outline-none focus:border-[#C8F542]"
                  />
                </div>
                <div className="col-span-1 space-y-1">
                  <label
                    htmlFor="profile-edit-age"
                    className="block text-xs font-medium text-[#ACB7B4]"
                  >
                    Edad
                  </label>
                  <input
                    id="profile-edit-age"
                    type="number"
                    min={12}
                    max={99}
                    value={editAge}
                    onChange={(e) => setEditAge(e.target.value)}
                    placeholder="26"
                    className="tabular-nums w-full rounded-2xl border border-white/[0.12] bg-[#0A0C0A] px-3 py-2.5 text-center text-sm text-white placeholder-[#525852] outline-none focus:border-[#C8F542]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="profile-edit-phone"
                  className="block text-xs font-medium text-[#ACB7B4]"
                >
                  Teléfono / WhatsApp *
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#85928E]" />
                  <input
                    id="profile-edit-phone"
                    type="tel"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    placeholder="+54 9 11 ..."
                    className="w-full rounded-2xl border border-white/[0.12] bg-[#0A0C0A] py-2.5 pl-9 pr-3 text-sm text-white placeholder-[#525852] outline-none focus:border-[#C8F542]"
                  />
                </div>
              </div>

              {/* Apartado separado de campos opcionales */}
              <div className="space-y-3 rounded-2xl border border-white/[0.06] bg-[#141919] p-3.5">
                <div className="border-b border-white/[0.06] pb-2">
                  <p className="text-xs font-bold text-white">
                    Información adicional{" "}
                    <strong className="font-extrabold text-[#C8F542]">
                      (Opcional)
                    </strong>
                  </p>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="profile-edit-email"
                    className="block text-xs font-medium text-[#ACB7B4]"
                  >
                    Correo de contacto
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#85928E]" />
                    <input
                      id="profile-edit-email"
                      type="email"
                      value={editEmail}
                      onChange={(e) => setEditEmail(e.target.value)}
                      placeholder="tu@email.com"
                      className="w-full rounded-2xl border border-white/[0.12] bg-[#0A0C0A] py-2.5 pl-9 pr-3 text-sm text-white placeholder-[#525852] outline-none focus:border-[#C8F542]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-[#ACB7B4]">
                    Nivel de experiencia
                  </span>
                  <div className="grid grid-cols-3 gap-1 rounded-full border border-white/[0.12] bg-[#0A0C0A] p-1">
                    {(
                      [
                        "Principiante",
                        "Intermedio",
                        "Avanzado",
                      ] as ExperienceLevel[]
                    ).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setEditLevel(lvl)}
                        className={`rounded-full py-1.5 text-[11px] font-bold transition-colors ${
                          editLevel === lvl
                            ? "bg-[#C8F542] text-[#0A0C0A]"
                            : "text-[#ACB7B4] hover:text-white"
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="profile-edit-goal"
                    className="block text-xs font-medium text-[#ACB7B4]"
                  >
                    Objetivo principal
                  </label>
                  <input
                    id="profile-edit-goal"
                    type="text"
                    value={editGoal}
                    onChange={(e) => setEditGoal(e.target.value)}
                    placeholder="Ej: Ganar fuerza, hipertrofia o salud"
                    className="w-full rounded-2xl border border-white/[0.12] bg-[#0A0C0A] px-3.5 py-2.5 text-sm text-white placeholder-[#525852] outline-none focus:border-[#C8F542]"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="profile-edit-health"
                    className="block text-xs font-medium text-[#ACB7B4]"
                  >
                    Lesiones o molestias
                  </label>
                  <textarea
                    id="profile-edit-health"
                    rows={2}
                    value={editHealthNotes}
                    onChange={(e) => setEditHealthNotes(e.target.value)}
                    placeholder="Ej: Molestia leve en rodilla derecha..."
                    className="w-full resize-none rounded-2xl border border-white/[0.12] bg-[#0A0C0A] px-3.5 py-2.5 text-sm text-white placeholder-[#525852] outline-none focus:border-[#C8F542]"
                  />
                </div>
              </div>

              {editError && (
                <p className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-2 text-xs text-red-300">
                  {editError}
                </p>
              )}

              <div className="grid w-full grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="flex h-11 w-full items-center justify-center gap-1.5 rounded-full border border-white/[0.12] bg-[#0A0C0A] px-3 text-xs font-bold text-[#ACB7B4] transition-all hover:border-white/25 hover:text-white active:scale-[0.98] sm:text-sm"
                >
                  <span className="truncate">Cancelar</span>
                </button>
                <button
                  type="submit"
                  className="flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-[#C8F542] px-3 text-xs font-extrabold text-[#0A0C0A] shadow-[0_6px_18px_rgba(200,245,66,0.2)] transition-all hover:bg-[#B7E632] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
                >
                  <span className="truncate">Guardar Cambios</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AtSign,
  Check,
  Dumbbell,
  Globe,
  KeyRound,
  LogOut,
  Mail,
  Pencil,
  Phone,
  ShieldCheck,
  Users,
  Video,
  Wallet,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

/**
 * Pestaña de Perfil del Entrenador: muestra su ficha pública en 3 bloques
 * (Identidad + Bio, Contacto Directo y Redes Sociales), métricas del estudio
 * y modal completo de edición.
 */
export function TrainerProfileTab() {
  const {
    activeTrainer,
    students,
    workoutSessions,
    updateTrainer,
    setRole,
  } = useApp();

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const [coachName, setCoachName] = useState("");
  const [coachAge, setCoachAge] = useState("");
  const [coachStudio, setCoachStudio] = useState("");
  const [coachSpecialty, setCoachSpecialty] = useState("");
  const [coachEmail, setCoachEmail] = useState("");
  const [coachPhone, setCoachPhone] = useState("");
  const [coachBio, setCoachBio] = useState("");
  const [coachInstagram, setCoachInstagram] = useState("");
  const [coachTiktok, setCoachTiktok] = useState("");
  const [coachYoutube, setCoachYoutube] = useState("");
  const [coachWebsite, setCoachWebsite] = useState("");
  const [coachPaymentAlias, setCoachPaymentAlias] = useState("");
  const [profileError, setProfileError] = useState<string | null>(null);

  const trainerStudents = useMemo(
    () => students.filter((s) => s.trainerId === activeTrainer?.id),
    [students, activeTrainer]
  );

  const activeStudentsCount = useMemo(
    () => trainerStudents.filter((s) => s.status === "active").length,
    [trainerStudents]
  );

  const totalSessionsCount = useMemo(() => {
    const ids = new Set(trainerStudents.map((s) => s.id));
    return workoutSessions.filter((w) => ids.has(w.studentId)).length;
  }, [trainerStudents, workoutSessions]);

  if (!activeTrainer) return null;

  const openEditModal = () => {
    setCoachName(activeTrainer.name);
    setCoachAge(activeTrainer.age ? String(activeTrainer.age) : "");
    setCoachStudio(activeTrainer.studioName);
    setCoachSpecialty(activeTrainer.specialty);
    setCoachEmail(activeTrainer.email);
    setCoachPhone(activeTrainer.phone ?? "");
    setCoachBio(activeTrainer.bio ?? "");
    setCoachInstagram(activeTrainer.instagram ?? "");
    setCoachTiktok(activeTrainer.tiktok ?? "");
    setCoachYoutube(activeTrainer.youtube ?? "");
    setCoachWebsite(activeTrainer.website ?? "");
    setCoachPaymentAlias(activeTrainer.paymentAlias ?? "");
    setProfileError(null);
    setIsEditOpen(true);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);

    if (!coachName.trim() || !coachStudio.trim() || !coachEmail.trim()) {
      setProfileError("Completá nombre, estudio y email profesional.");
      return;
    }

    let parsedAge: number | undefined;
    const trimmedAge = coachAge.trim();
    if (trimmedAge) {
      const n = Number(trimmedAge);
      if (!Number.isFinite(n) || n < 18 || n > 99) {
        setProfileError("Ingresá una edad válida entre 18 y 99 años.");
        return;
      }
      parsedAge = Math.round(n);
    }

    updateTrainer(activeTrainer.id, {
      name: coachName,
      studioName: coachStudio,
      specialty: coachSpecialty || "Entrenamiento Personalizado",
      email: coachEmail,
      age: parsedAge,
      phone: coachPhone,
      bio: coachBio,
      instagram: coachInstagram,
      tiktok: coachTiktok,
      youtube: coachYoutube,
      website: coachWebsite,
      paymentAlias: coachPaymentAlias,
    });

    setIsEditOpen(false);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  const contactRows = [
    {
      label: "Teléfono / WhatsApp",
      value: activeTrainer.phone || "Sin teléfono cargado",
      isEmpty: !activeTrainer.phone?.trim(),
      isTabular: true,
      icon: Phone,
    },
    {
      label: "Correo profesional",
      value: activeTrainer.email,
      isEmpty: !activeTrainer.email.trim(),
      isTabular: false,
      icon: Mail,
    },
    {
      label: "Alias / CBU para cobro de cuotas",
      value: activeTrainer.paymentAlias || "Sin alias cargado",
      isEmpty: !activeTrainer.paymentAlias?.trim(),
      isTabular: false,
      icon: Wallet,
    },
  ];

  const socialItems = [
    activeTrainer.instagram
      ? { label: "Instagram", value: activeTrainer.instagram, icon: AtSign }
      : null,
    activeTrainer.tiktok
      ? { label: "TikTok", value: activeTrainer.tiktok, icon: AtSign }
      : null,
    activeTrainer.youtube
      ? { label: "YouTube", value: activeTrainer.youtube, icon: Video }
      : null,
    activeTrainer.website
      ? { label: "Sitio Web", value: activeTrainer.website, icon: Globe }
      : null,
  ].filter(Boolean) as {
    label: string;
    value: string;
    icon: React.ComponentType<{ className?: string }>;
  }[];

  return (
    <div className="mx-auto max-w-xl space-y-4">
      {/* Tarjeta superior centrada */}
      <header className="rounded-[28px] border border-white/[0.12] bg-[#1E2424] p-6 text-center">
        {savedNotice && (
          <div className="animate-kilo-pop mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#C8F542]/40 bg-[#C8F542]/15 px-3 py-1 text-[11px] font-bold text-[#C8F542]">
            <Check className="h-3.5 w-3.5" />
            ¡Perfil actualizado!
          </div>
        )}
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#C8F542] text-xl font-extrabold text-[#0A0C0A]">
          {activeTrainer.avatarInitials}
        </div>
        <h1 className="mt-3 text-xl font-extrabold text-white">
          {activeTrainer.name}
        </h1>
        <p className="mt-0.5 text-xs font-bold text-[#C8F542]">
          {activeTrainer.studioName}
        </p>
        <span className="mt-2 inline-block rounded-full border border-white/[0.12] bg-[#0A0C0A] px-3 py-1 text-[11px] font-semibold text-[#D0D5CE]">
          {activeTrainer.specialty}
        </span>
      </header>

      {/* Ficha estructurada en 3 bloques + botón Editar Perfil */}
      <section className="space-y-3 rounded-[24px] border border-white/[0.12] bg-[#1E2424] p-4 sm:p-5">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#C8F542]">
            Mi Perfil Coach
          </p>
          <h2 className="mt-0.5 text-base font-extrabold tracking-tight text-white">
            Datos Públicos del Entrenador
          </h2>
        </div>

        {/* Bloque 1: Identidad, Edad, Estudio, Especialidad y Bio */}
        <div className="rounded-2xl border border-white/[0.06] bg-[#0A0C0A] p-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#85928E]">
                Nombre completo
              </p>
              <p className="mt-0.5 truncate text-base font-extrabold text-white">
                {activeTrainer.name}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#85928E]">
                Edad
              </p>
              <p
                className={`tabular-nums mt-0.5 text-base font-extrabold ${
                  activeTrainer.age ? "text-[#C8F542]" : "text-[#85928E]"
                }`}
              >
                {activeTrainer.age ? `${activeTrainer.age} años` : "—"}
              </p>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3 border-t border-white/[0.06] pt-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#85928E]">
                <Dumbbell className="h-3 w-3 shrink-0 text-[#C8F542]" />
                <span>Estudio / Marca</span>
              </div>
              <p className="mt-1 truncate text-xs font-bold text-white">
                {activeTrainer.studioName}
              </p>
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#85928E]">
                <ShieldCheck className="h-3 w-3 shrink-0 text-[#C8F542]" />
                <span>Especialidad</span>
              </div>
              <p className="mt-1 truncate text-xs font-bold text-[#C8F542]">
                {activeTrainer.specialty || "Sin especificar"}
              </p>
            </div>
          </div>

          {activeTrainer.bio && (
            <p className="mt-3 border-t border-white/[0.06] pt-3 text-xs leading-relaxed text-[#D0D5CE]">
              {activeTrainer.bio}
            </p>
          )}
        </div>

        {/* Bloque 2: Contacto Directo */}
        <div className="divide-y divide-white/[0.06] rounded-2xl border border-white/[0.06] bg-[#0A0C0A]">
          {contactRows.map((row) => {
            const Icon = row.icon;
            return (
              <div
                key={row.label}
                className="flex items-center gap-3 px-3.5 py-2.5"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1E2424] text-[#C8F542]">
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#85928E]">
                    {row.label}
                  </p>
                  <p
                    className={`truncate text-sm font-semibold ${
                      row.isTabular ? "tabular-nums" : ""
                    } ${row.isEmpty ? "text-[#85928E]" : "text-white"}`}
                  >
                    {row.value}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bloque 3: Redes Sociales */}
        <div className="space-y-2">
          <p className="px-1 text-[10px] font-bold uppercase tracking-wider text-[#85928E]">
            Redes Sociales
          </p>
          {socialItems.length > 0 ? (
            <div
              className={`grid gap-2 ${
                socialItems.length >= 2 ? "grid-cols-2" : "grid-cols-1"
              }`}
            >
              {socialItems.map((soc) => {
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
          ) : (
            <div className="rounded-2xl border border-white/[0.06] bg-[#0A0C0A] px-3.5 py-2.5 text-xs text-[#85928E]">
              Sin redes sociales cargadas
            </div>
          )}
        </div>

        <div className="pt-1">
          <button
            type="button"
            onClick={openEditModal}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#C8F542] text-sm font-extrabold text-[#0A0C0A] shadow-[0_6px_20px_rgba(200,245,66,0.22)] transition-colors hover:bg-[#B7E632] active:scale-[0.98]"
          >
            <Pencil className="h-4 w-4" />
            Editar Perfil
          </button>
        </div>
      </section>

      {/* Tarjeta de Cupos / Códigos de Alumno (B2B) */}
      <section className="space-y-3.5 rounded-[24px] border border-white/[0.12] bg-[#1E2424] p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#C8F542]/15 text-[#C8F542]">
            <KeyRound className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#C8F542]">
              Cupos para Nuevos Alumnos
            </p>
            <p className="tabular-nums text-lg font-extrabold text-white">
              {activeTrainer.inviteCredits ?? 0}{" "}
              {(activeTrainer.inviteCredits ?? 0) === 1
                ? "código disponible"
                : "códigos disponibles"}
            </p>
            <p className="mt-0.5 text-xs text-[#ACB7B4]">
              Los cupos son cargados por el administrador de KiloApp.
            </p>
          </div>
        </div>

        <a
          href={buildWhatsAppUrl(
            "",
            `Hola! Soy ${activeTrainer.name} (${activeTrainer.studioName}). Quiero solicitar más cupos de códigos para alumnos en KiloApp.`
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-[#25D366]/40 bg-[#25D366]/12 text-xs font-extrabold text-white transition-colors hover:bg-[#25D366]/20 active:scale-[0.98]"
        >
          <WhatsAppIcon className="h-4 w-4 text-[#25D366]" />
          Solicitar más códigos
        </a>
      </section>

      {/* 3 métricas rápidas del estudio */}
      <section className="grid grid-cols-3 gap-2.5">
        <div className="rounded-[22px] border border-white/[0.12] bg-[#1E2424] p-3.5 text-center">
          <Users className="mx-auto h-4 w-4 text-[#C8F542]" />
          <p className="tabular-nums mt-1.5 text-lg font-extrabold text-white">
            {trainerStudents.length}
          </p>
          <p className="text-[11px] text-[#ACB7B4]">Alumnos</p>
        </div>
        <div className="rounded-[22px] border border-white/[0.12] bg-[#1E2424] p-3.5 text-center">
          <ShieldCheck className="mx-auto h-4 w-4 text-[#C8F542]" />
          <p className="tabular-nums mt-1.5 text-lg font-extrabold text-[#C8F542]">
            {activeStudentsCount}
          </p>
          <p className="text-[11px] text-[#ACB7B4]">Activos</p>
        </div>
        <div className="rounded-[22px] border border-white/[0.12] bg-[#1E2424] p-3.5 text-center">
          <Activity className="mx-auto h-4 w-4 text-[#C8F542]" />
          <p className="tabular-nums mt-1.5 text-lg font-extrabold text-white">
            {totalSessionsCount}
          </p>
          <p className="text-[11px] text-[#ACB7B4]">Sesiones</p>
        </div>
      </section>

      <Link
        href="/"
        onClick={() => setRole(null)}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-full border border-white/[0.12] bg-[#1E2424] text-sm font-bold text-[#F7F9F5] transition-colors hover:border-red-500/40 hover:text-red-300"
      >
        <LogOut className="h-4 w-4" />
        Cerrar sesión / Ir al Login
      </Link>

      {/* Modal Editar Perfil del Entrenador */}
      {isEditOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="animate-kilo-fade-up max-h-[88vh] w-full max-w-md overflow-y-auto rounded-[28px] border border-white/[0.12] bg-[#1E2424] p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.12] pb-3.5">
              <div>
                <h2 className="text-lg font-extrabold text-white">
                  Editar Perfil del Entrenador
                </h2>
                <p className="text-xs text-[#ACB7B4]">
                  Actualizá tus datos públicos visibles para alumnos y panel.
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

            <form onSubmit={handleSaveProfile} className="mt-4 space-y-3.5">
              {/* Bloque 1: Datos principales */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="col-span-2 space-y-1">
                  <label className="block text-xs font-medium text-[#ACB7B4]">
                    Nombre completo *
                  </label>
                  <input
                    type="text"
                    value={coachName}
                    onChange={(e) => setCoachName(e.target.value)}
                    placeholder="Ej: Ernesto Escobar"
                    className="w-full rounded-2xl border border-white/[0.12] bg-[#0A0C0A] px-3.5 py-2.5 text-sm text-white placeholder-[#525852] outline-none focus:border-[#C8F542]"
                  />
                </div>
                <div className="col-span-1 space-y-1">
                  <label className="block text-xs font-medium text-[#ACB7B4]">
                    Edad
                  </label>
                  <input
                    type="number"
                    min={18}
                    max={99}
                    value={coachAge}
                    onChange={(e) => setCoachAge(e.target.value)}
                    placeholder="32"
                    className="tabular-nums w-full rounded-2xl border border-white/[0.12] bg-[#0A0C0A] px-3 py-2.5 text-center text-sm text-white placeholder-[#525852] outline-none focus:border-[#C8F542]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#ACB7B4]">
                  Estudio / Marca *
                </label>
                <input
                  type="text"
                  value={coachStudio}
                  onChange={(e) => setCoachStudio(e.target.value)}
                  placeholder="Ej: Kilo Performance Lab"
                  className="w-full rounded-2xl border border-white/[0.12] bg-[#0A0C0A] px-3.5 py-2.5 text-sm text-white placeholder-[#525852] outline-none focus:border-[#C8F542]"
                />
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#ACB7B4]">
                    Email profesional *
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#85928E]" />
                    <input
                      type="email"
                      value={coachEmail}
                      onChange={(e) => setCoachEmail(e.target.value)}
                      placeholder="coach@tumarca.com"
                      className="w-full rounded-2xl border border-white/[0.12] bg-[#0A0C0A] py-2.5 pl-9 pr-3 text-sm text-white placeholder-[#525852] outline-none focus:border-[#C8F542]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#ACB7B4]">
                    Teléfono / WhatsApp
                  </label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#85928E]" />
                    <input
                      type="tel"
                      value={coachPhone}
                      onChange={(e) => setCoachPhone(e.target.value)}
                      placeholder="+54 9 11 ..."
                      className="w-full rounded-2xl border border-white/[0.12] bg-[#0A0C0A] py-2.5 pl-9 pr-3 text-sm text-white placeholder-[#525852] outline-none focus:border-[#C8F542]"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#ACB7B4]">
                  Alias / CBU para recordatorios de cuota
                </label>
                <div className="relative">
                  <Wallet className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#85928E]" />
                  <input
                    type="text"
                    value={coachPaymentAlias}
                    onChange={(e) => setCoachPaymentAlias(e.target.value)}
                    placeholder="ej: ernesto.kilo.mp"
                    className="w-full rounded-2xl border border-white/[0.12] bg-[#0A0C0A] py-2.5 pl-9 pr-3 text-sm text-white placeholder-[#525852] outline-none focus:border-[#C8F542]"
                  />
                </div>
              </div>

              {/* Bloque 2: Información adicional (Opcional) */}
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
                  <label className="block text-xs font-medium text-[#ACB7B4]">
                    Especialidad
                  </label>
                  <input
                    type="text"
                    value={coachSpecialty}
                    onChange={(e) => setCoachSpecialty(e.target.value)}
                    placeholder="Ej: Fuerza e Hipertrofia"
                    className="w-full rounded-2xl border border-white/[0.12] bg-[#0A0C0A] px-3.5 py-2.5 text-sm text-white placeholder-[#525852] outline-none focus:border-[#C8F542]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#ACB7B4]">
                    Presentación / Bio
                  </label>
                  <textarea
                    rows={2}
                    value={coachBio}
                    onChange={(e) => setCoachBio(e.target.value)}
                    placeholder="Contale a tus alumnos sobre tu enfoque o experiencia..."
                    className="w-full resize-none rounded-2xl border border-white/[0.12] bg-[#0A0C0A] px-3.5 py-2.5 text-sm text-white placeholder-[#525852] outline-none focus:border-[#C8F542]"
                  />
                </div>
              </div>

              {/* Bloque 3: Redes sociales (Opcional) */}
              <div className="space-y-3 rounded-2xl border border-white/[0.06] bg-[#141919] p-3.5">
                <div className="border-b border-white/[0.06] pb-2">
                  <p className="text-xs font-bold text-white">
                    Redes sociales{" "}
                    <strong className="font-extrabold text-[#C8F542]">
                      (Opcional)
                    </strong>
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[#ACB7B4]">
                      Instagram
                    </label>
                    <div className="relative">
                      <AtSign className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#85928E]" />
                      <input
                        type="text"
                        value={coachInstagram}
                        onChange={(e) => setCoachInstagram(e.target.value)}
                        placeholder="@tuusuario"
                        className="w-full rounded-2xl border border-white/[0.12] bg-[#0A0C0A] py-2.5 pl-9 pr-3 text-sm text-white placeholder-[#525852] outline-none focus:border-[#C8F542]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[#ACB7B4]">
                      TikTok
                    </label>
                    <div className="relative">
                      <AtSign className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#85928E]" />
                      <input
                        type="text"
                        value={coachTiktok}
                        onChange={(e) => setCoachTiktok(e.target.value)}
                        placeholder="@tuusuario"
                        className="w-full rounded-2xl border border-white/[0.12] bg-[#0A0C0A] py-2.5 pl-9 pr-3 text-sm text-white placeholder-[#525852] outline-none focus:border-[#C8F542]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[#ACB7B4]">
                      YouTube
                    </label>
                    <div className="relative">
                      <Video className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#85928E]" />
                      <input
                        type="text"
                        value={coachYoutube}
                        onChange={(e) => setCoachYoutube(e.target.value)}
                        placeholder="youtube.com/@canal"
                        className="w-full rounded-2xl border border-white/[0.12] bg-[#0A0C0A] py-2.5 pl-9 pr-3 text-sm text-white placeholder-[#525852] outline-none focus:border-[#C8F542]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[#ACB7B4]">
                      Sitio Web
                    </label>
                    <div className="relative">
                      <Globe className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#85928E]" />
                      <input
                        type="text"
                        value={coachWebsite}
                        onChange={(e) => setCoachWebsite(e.target.value)}
                        placeholder="tumarca.com"
                        className="w-full rounded-2xl border border-white/[0.12] bg-[#0A0C0A] py-2.5 pl-9 pr-3 text-sm text-white placeholder-[#525852] outline-none focus:border-[#C8F542]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {profileError && (
                <p className="rounded-2xl border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs text-red-300">
                  {profileError}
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

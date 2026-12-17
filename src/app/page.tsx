"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Dumbbell,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Phone,
  Smartphone,
  Sparkles,
  Ticket,
  TrendingUp,
  UserPlus,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { ExperienceLevel } from "@/types";

type EntryMode = "student" | "student_onboarding" | "trainer";
type TrainerTab = "login" | "register_trainer";

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCode = searchParams.get("code")?.trim().toUpperCase() ?? "";
  const initialModeParam = searchParams.get("mode");

  const {
    loginWithInviteCode,
    completeStudentOnboarding,
    loginWithCredentials,
    registerTrainer,
    setRole,
    setActiveTrainerId,
    exercises,
    students,
  } = useApp();

  const [entryMode, setEntryMode] = useState<EntryMode>(() =>
    initialCode ? "student" : initialModeParam === "trainer" ? "trainer" : "student"
  );
  const [trainerTab, setTrainerTab] = useState<TrainerTab>("login");
  const [showPassword, setShowPassword] = useState(false);

  // Estado ingreso por código de alumno
  const [inviteCode, setInviteCode] = useState(() => initialCode);
  const [studentError, setStudentError] = useState<string | null>(null);

  // Estado onboarding de alumno nuevo (primer ingreso)
  const [pendingStudentId, setPendingStudentId] = useState<string | null>(null);
  const [onbName, setOnbName] = useState("");
  const [onbAge, setOnbAge] = useState("");
  const [onbPhone, setOnbPhone] = useState("");
  const [onbEmail, setOnbEmail] = useState("");
  const [onbLevel, setOnbLevel] = useState<ExperienceLevel>("Principiante");
  const [onbGoal, setOnbGoal] = useState("");
  const [onbHealthNotes, setOnbHealthNotes] = useState("");
  const [onbError, setOnbError] = useState<string | null>(null);

  // Estado login entrenador
  const [email, setEmail] = useState("ernesto@kiloapp.fit");
  const [password, setPassword] = useState("kilo2026");
  const [loginError, setLoginError] = useState<string | null>(null);

  // Estado registro entrenador
  const [trainerName, setTrainerName] = useState("");
  const [studioName, setStudioName] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [registerError, setRegisterError] = useState<string | null>(null);

  const handleStudentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStudentError(null);
    const result = loginWithInviteCode(inviteCode);
    if (!result.ok) {
      setStudentError(result.error ?? "No se pudo validar el código.");
      return;
    }

    if (result.needsOnboarding && result.studentId) {
      const target = students.find((s) => s.id === result.studentId);
      setPendingStudentId(result.studentId);
      setOnbName(
        target?.name && target.name !== "Nuevo Alumno" ? target.name : ""
      );
      setOnbAge(target?.age ? String(target.age) : "");
      setOnbPhone(target?.phone ?? "");
      setOnbEmail(target?.email ?? "");
      setOnbLevel(target?.experienceLevel ?? "Principiante");
      setOnbGoal(target?.goal ?? "");
      setOnbHealthNotes(target?.healthNotes ?? "");
      setOnbError(null);
      setEntryMode("student_onboarding");
      return;
    }

    if (result.redirectPath) {
      router.push(result.redirectPath);
    }
  };

  const handleOnboardingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setOnbError(null);
    if (!pendingStudentId) return;

    const trimmedName = onbName.trim();
    const parsedAge = Number(onbAge);
    const trimmedPhone = onbPhone.trim();

    if (!trimmedName) {
      setOnbError("Ingresá tu nombre completo para continuar.");
      return;
    }
    if (!Number.isFinite(parsedAge) || parsedAge < 12 || parsedAge > 99) {
      setOnbError("Ingresá una edad válida (entre 12 y 99 años).");
      return;
    }
    if (!trimmedPhone) {
      setOnbError("Ingresá un teléfono o WhatsApp de contacto.");
      return;
    }

    completeStudentOnboarding(pendingStudentId, {
      name: trimmedName,
      age: Math.round(parsedAge),
      phone: trimmedPhone,
      email: onbEmail.trim() || undefined,
      experienceLevel: onbLevel,
      goal: onbGoal.trim() || undefined,
      healthNotes: onbHealthNotes.trim() || undefined,
    });
    router.push("/student");
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const result = loginWithCredentials(email);
    if (!result.ok || !result.redirectPath) {
      setLoginError(result.error ?? "No se pudo iniciar sesión.");
      return;
    }
    router.push(result.redirectPath);
  };

  const handleTrainerQuickFill = () => {
    setTrainerTab("login");
    setEmail("ernesto@kiloapp.fit");
    setPassword("kilo2026");
    setLoginError(null);
    setActiveTrainerId("trainer-1");
    setRole("trainer");
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRegisterError(null);

    if (!trainerName.trim() || !studioName.trim() || !registerEmail.trim()) {
      setRegisterError("Completá nombre, estudio y email para continuar.");
      return;
    }
    if (registerPassword.trim().length < 4) {
      setRegisterError("Ingresá una contraseña de al menos 4 caracteres.");
      return;
    }

    registerTrainer({
      name: trainerName,
      email: registerEmail,
      studioName,
      specialty,
    });
    router.push("/trainer");
  };

  const demoStudents = [...students]
    .filter((s) => s.status === "active")
    .sort((a, b) =>
      Number(a.onboardingCompleted !== false) -
      Number(b.onboardingCompleted !== false)
    )
    .slice(0, 3);

  const pendingStudent = pendingStudentId
    ? students.find((s) => s.id === pendingStudentId)
    : undefined;

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#1E2424] text-[#F7F9F5]">
      {/* Barra superior en gris contenedor */}
      <header className="mx-auto flex min-h-[88px] w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <div className="inline-flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#C8F542] text-[#0A0C0A] shadow-[0_4px_12px_rgba(200,245,66,0.3)]">
            <Dumbbell className="h-5 w-5 stroke-[2.5]" />
          </span>
          <span className="text-base font-extrabold tracking-tight text-white">
            KiloApp
          </span>
        </div>

        <span className="rounded-full border border-white/[0.12] bg-[#272F2F] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#C8F542] shadow-sm">
          B2B Fitness
        </span>
      </header>

      <main className="relative flex-1 rounded-t-[36px] bg-[#0B0D0B] text-[#F7F9F5] shadow-[0_-10px_34px_rgba(10,12,10,0.16)] lg:mx-auto lg:mb-6 lg:w-[calc(100%-3rem)] lg:max-w-6xl lg:rounded-[36px]">
        <div className="mx-auto flex max-w-6xl flex-col justify-start px-4 pt-5 pb-20 sm:justify-center sm:px-6 lg:grid lg:grid-cols-12 lg:items-center lg:gap-10 lg:px-8 lg:py-8">
        {/* Mini banner deportivo en móvil con fotografía nítida a la derecha */}
        <section className="mx-auto mb-3.5 w-full max-w-md lg:hidden">
          <div className="relative flex min-h-[176px] flex-col justify-between overflow-hidden rounded-[26px] border border-white/10 bg-[#1E2424] p-4 shadow-xl">
            <img
              src="/images/plan-strength.jpg"
              alt="Atleta KiloApp entrenando"
              className="absolute inset-0 h-full w-full object-cover object-[80%_20%] brightness-110"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#0A0C0A]/90 via-[#0A0C0A]/45 to-transparent"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#0A0C0A]/65 via-transparent to-transparent"
            />

            <div className="relative z-10 flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#0A0C0A]/75 px-2.5 py-1 backdrop-blur-md">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#C8F542] text-[#0A0C0A]">
                  <Dumbbell className="h-3 w-3 stroke-[2.5]" />
                </span>
                <span className="text-[11px] font-bold tracking-wide text-white">
                  KILOAPP
                </span>
              </div>

              <span className="rounded-full border border-[#C8F542]/35 bg-[#0A0C0A]/70 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#C8F542] backdrop-blur-md">
                B2B Fitness
              </span>
            </div>

            <div className="relative z-10 mt-6 max-w-[68%]">
              <h1 className="text-[1.35rem] font-extrabold uppercase leading-[1.06] tracking-tight text-white">
                Entrená más fuerte.
                <span className="block text-[#C8F542]">
                  Superá cada marca.
                </span>
              </h1>
              <p className="mt-1.5 text-[11px] leading-snug text-[#E2E6DF]">
                Tu rutina personalizada y tus marcas, siempre a mano.
              </p>
            </div>
          </div>
        </section>

        {/* Columna izquierda: Hero Fotográfico Deportivo (solo Desktop) */}
        <section className="hidden lg:col-span-6 lg:block">
          <div className="relative flex min-h-[420px] flex-col justify-between overflow-hidden rounded-[32px] border border-white/10 bg-[#1E2424] p-6 shadow-2xl sm:p-8 lg:min-h-[600px]">
            <img
              src="/images/hero-athlete.jpg"
              alt="Atleta entrenando en estudio KiloApp"
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#0A0C0A] via-[#0A0C0A]/65 to-[#0A0C0A]/30"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#0A0C0A]/85 via-[#0A0C0A]/40 to-transparent"
            />

            {/* Top brand badge */}
            <div className="relative z-10 flex items-center justify-between">
              <div className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-[#0A0C0A]/75 px-3.5 py-1.5 backdrop-blur-md">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#C8F542] text-[#0A0C0A]">
                  <Dumbbell className="h-3.5 w-3.5 stroke-[2.5]" />
                </span>
                <span className="text-xs font-bold tracking-wide text-white">
                  KILOAPP{" "}
                  <span className="font-normal text-[#ACB7B4]">
                    · B2B FITNESS
                  </span>
                </span>
              </div>

              <span className="hidden rounded-full border border-[#C8F542]/35 bg-[#C8F542]/15 px-3 py-1 text-[11px] font-semibold text-[#C8F542] backdrop-blur-md sm:inline-flex">
                MVP v1 Local
              </span>
            </div>

            {/* Bottom hero copy + glass metrics */}
            <div className="relative z-10 mt-16 space-y-5">
              <div>
                <h1 className="text-3xl font-extrabold uppercase tracking-tight text-white sm:text-4xl lg:text-[2.75rem] lg:leading-[1.06]">
                  Entrená más fuerte.
                  <span className="block text-[#C8F542]">
                    Superá cada marca.
                  </span>
                </h1>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-[#D0D5CE]">
                  Entrenamientos personalizados, control experto de tu coach y
                  registro con una sola mano desde el gimnasio.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-2xl border border-white/10 bg-[#0A0C0A]/75 p-3 backdrop-blur-md">
                  <Smartphone className="h-4 w-4 text-[#C8F542]" />
                  <p className="mt-1.5 text-sm font-bold text-white">
                    Mobile
                  </p>
                  <p className="text-[11px] text-[#ACB7B4]">1 toque carga</p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#0A0C0A]/75 p-3 backdrop-blur-md">
                  <Activity className="h-4 w-4 text-[#C8F542]" />
                  <p className="tabular-nums mt-1.5 text-sm font-bold text-white">
                    {exercises.length} Ejerc.
                  </p>
                  <p className="text-[11px] text-[#ACB7B4]">YouTube HD</p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#0A0C0A]/75 p-3 backdrop-blur-md">
                  <TrendingUp className="h-4 w-4 text-[#C8F542]" />
                  <p className="tabular-nums mt-1.5 text-sm font-bold text-white">
                    {students.filter((s) => s.status === "active").length}{" "}
                    Activos
                  </p>
                  <p className="text-[11px] text-[#ACB7B4]">PRs en vivo</p>
                </div>
              </div>

              <p className="hidden items-center gap-2 text-xs text-[#ACB7B4] lg:flex">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#C8F542]" />
                Acceso instantáneo para alumnos con código privado · Sin
                registro previo
              </p>
            </div>
          </div>
        </section>

        {/* Columna derecha: Acceso Alumno por Código o Portal Entrenador */}
        <section className="lg:col-span-6">
          <div className="mx-auto w-full max-w-md rounded-[28px] border border-white/[0.12] bg-[#1E2424] p-5 shadow-2xl sm:rounded-[32px] sm:p-8">
            {entryMode === "student" ? (
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#C8F542]/30 bg-[#C8F542]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#C8F542]">
                  <Ticket className="h-3.5 w-3.5" />
                  Acceso Alumno · Sin correo
                </div>

                <div>
                  <h2 className="text-2xl font-extrabold tracking-tight text-white">
                    Ingresar como Alumno
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#ACB7B4]">
                    Ingresá el código de invitación de tu entrenador para ver tu
                    rutina del día.
                  </p>
                </div>

                <form onSubmit={handleStudentSubmit} className="space-y-3.5">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="invite-code"
                      className="block text-xs font-medium text-[#ACB7B4]"
                    >
                      Código de invitación
                    </label>
                    <div className="relative">
                      <KeyRound className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C8F542]" />
                      <input
                        id="invite-code"
                        type="text"
                        value={inviteCode}
                        onChange={(e) => {
                          setInviteCode(e.target.value.toUpperCase());
                          if (studentError) setStudentError(null);
                        }}
                        placeholder="KILO-LV92"
                        autoCapitalize="characters"
                        autoComplete="off"
                        className="w-full rounded-2xl border border-white/[0.1] bg-[#0A0C0A] py-3.5 pl-11 pr-4 font-mono text-lg font-bold uppercase tracking-[0.2em] text-white placeholder-[#4A5049] outline-none transition-colors focus:border-[#C8F542]"
                      />
                    </div>
                  </div>

                  {studentError && (
                    <p className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
                      {studentError}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="group flex h-14 w-full items-center justify-between rounded-full bg-[#C8F542] pl-6 pr-2 text-sm font-bold text-[#0A0C0A] shadow-[0_8px_28px_rgba(200,245,66,0.22)] transition-all hover:bg-[#B7E632]"
                  >
                    <span>Entrar a mi Rutina</span>
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0A0C0A] text-[#C8F542] transition-transform group-hover:translate-x-0.5">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </button>
                </form>

                {/* Códigos demo rápidos */}
                <div className="rounded-2xl border border-white/[0.06] bg-[#0A0C0A] p-3.5">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#85928E]">
                    Códigos demo para probar
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {demoStudents.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setInviteCode(s.inviteCode);
                          setStudentError(null);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                          inviteCode.trim().toUpperCase() ===
                          s.inviteCode.toUpperCase()
                            ? "border-[#C8F542] bg-[#C8F542]/15 text-[#C8F542]"
                            : "border-white/[0.12] bg-[#1E2424] text-[#F7F9F5] hover:border-[#C8F542]/50"
                        }`}
                      >
                        <span className="font-mono font-bold text-[#C8F542]">
                          {s.inviteCode}
                        </span>
                        <span className="text-[#ACB7B4]">
                          ·{" "}
                          {s.onboardingCompleted === false
                            ? "Nuevo ingreso"
                            : s.name.split(" ")[0]}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Separador + botón para profesores */}
                <div className="border-t border-white/[0.12] pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setEntryMode("trainer");
                      setStudentError(null);
                    }}
                    className="flex w-full items-center justify-between rounded-2xl border border-white/[0.12] bg-[#0A0C0A] px-4 py-3 text-left transition-colors hover:border-[#C8F542]/50"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#C8F542]/15 text-[#C8F542]">
                        <Dumbbell className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-xs font-bold text-white">
                          ¿Sos entrenador?
                        </p>
                        <p className="text-[11px] text-[#ACB7B4]">
                          Ingresar como profesor
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-[#C8F542]" />
                  </button>
                </div>
              </div>
            ) : entryMode === "student_onboarding" ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C8F542]/30 bg-[#C8F542]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#C8F542]">
                    <Sparkles className="h-3.5 w-3.5" />
                    Primer ingreso · {pendingStudent?.inviteCode ?? inviteCode}
                  </span>
                </div>

                <div>
                  <h2 className="text-2xl font-extrabold tracking-tight text-white">
                    Completá tus datos
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#ACB7B4]">
                    Información básica para que tu entrenador personalice tu
                    seguimiento.
                  </p>
                </div>

                <form onSubmit={handleOnboardingSubmit} className="space-y-3">
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="col-span-2 space-y-1">
                      <label
                        htmlFor="onb-name"
                        className="block text-xs font-medium text-[#ACB7B4]"
                      >
                        Nombre completo *
                      </label>
                      <input
                        id="onb-name"
                        type="text"
                        value={onbName}
                        onChange={(e) => setOnbName(e.target.value)}
                        placeholder="Ej: Mateo Benítez"
                        className="w-full rounded-2xl border border-white/[0.12] bg-[#0A0C0A] px-3.5 py-2.5 text-sm text-white placeholder-[#525852] outline-none focus:border-[#C8F542]"
                      />
                    </div>
                    <div className="col-span-1 space-y-1">
                      <label
                        htmlFor="onb-age"
                        className="block text-xs font-medium text-[#ACB7B4]"
                      >
                        Edad *
                      </label>
                      <input
                        id="onb-age"
                        type="number"
                        min={12}
                        max={99}
                        value={onbAge}
                        onChange={(e) => setOnbAge(e.target.value)}
                        placeholder="26"
                        className="tabular-nums w-full rounded-2xl border border-white/[0.12] bg-[#0A0C0A] px-3 py-2.5 text-center text-sm text-white placeholder-[#525852] outline-none focus:border-[#C8F542]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="onb-phone"
                      className="block text-xs font-medium text-[#ACB7B4]"
                    >
                      Teléfono / WhatsApp *
                    </label>
                    <div className="relative">
                      <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#85928E]" />
                      <input
                        id="onb-phone"
                        type="tel"
                        value={onbPhone}
                        onChange={(e) => setOnbPhone(e.target.value)}
                        placeholder="+54 9 11 ..."
                        className="w-full rounded-2xl border border-white/[0.12] bg-[#0A0C0A] py-2.5 pl-9 pr-3 text-sm text-white placeholder-[#525852] outline-none focus:border-[#C8F542]"
                      />
                    </div>
                  </div>

                  {/* Apartado separado de campos opcionales */}
                  <div className="space-y-3 rounded-2xl border border-white/[0.06] bg-[#141919] p-3.5">
                    <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] pb-2">
                      <p className="text-xs font-bold text-white">
                        Información adicional{" "}
                        <strong className="font-extrabold text-[#C8F542]">
                          (Opcional)
                        </strong>
                      </p>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="onb-email"
                        className="block text-xs font-medium text-[#ACB7B4]"
                      >
                        Correo de contacto
                      </label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#85928E]" />
                        <input
                          id="onb-email"
                          type="email"
                          value={onbEmail}
                          onChange={(e) => setOnbEmail(e.target.value)}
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
                            onClick={() => setOnbLevel(lvl)}
                            className={`rounded-full py-1.5 text-[11px] font-bold transition-colors ${
                              onbLevel === lvl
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
                        htmlFor="onb-goal"
                        className="block text-xs font-medium text-[#ACB7B4]"
                      >
                        Objetivo principal
                      </label>
                      <input
                        id="onb-goal"
                        type="text"
                        value={onbGoal}
                        onChange={(e) => setOnbGoal(e.target.value)}
                        placeholder="Ej: Ganar fuerza, hipertrofia o salud"
                        className="w-full rounded-2xl border border-white/[0.12] bg-[#0A0C0A] px-3.5 py-2.5 text-sm text-white placeholder-[#525852] outline-none focus:border-[#C8F542]"
                      />
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="onb-health"
                        className="block text-xs font-medium text-[#ACB7B4]"
                      >
                        Lesiones o molestias
                      </label>
                      <textarea
                        id="onb-health"
                        rows={2}
                        value={onbHealthNotes}
                        onChange={(e) => setOnbHealthNotes(e.target.value)}
                        placeholder="Ej: Molestia leve en rodilla derecha..."
                        className="w-full resize-none rounded-2xl border border-white/[0.12] bg-[#0A0C0A] px-3.5 py-2.5 text-sm text-white placeholder-[#525852] outline-none focus:border-[#C8F542]"
                      />
                    </div>
                  </div>

                  {onbError && (
                    <p className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-2 text-xs text-red-300">
                      {onbError}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="group flex h-13 w-full items-center justify-between rounded-full bg-[#C8F542] pl-6 pr-2 text-sm font-bold text-[#0A0C0A] shadow-[0_8px_28px_rgba(200,245,66,0.22)] transition-all hover:bg-[#B7E632]"
                  >
                    <span>Guardar y Ver mi Rutina</span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0A0C0A] text-[#C8F542] transition-transform group-hover:translate-x-0.5">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </button>
                </form>

                <button
                  type="button"
                  onClick={() => {
                    setEntryMode("student");
                    setOnbError(null);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-full border border-white/[0.12] bg-[#0A0C0A] px-4 py-2 text-xs font-semibold text-[#ACB7B4] transition-colors hover:border-[#C8F542]/50 hover:text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5 text-[#C8F542]" />
                  Usar otro código
                </button>
              </div>
            ) : (
              <div>
                {/* Selector de Tabs en cápsula para Entrenador */}
                <div className="mb-6 grid grid-cols-2 rounded-full border border-white/[0.12] bg-[#0A0C0A] p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setTrainerTab("login");
                      setLoginError(null);
                    }}
                    className={`rounded-full px-3 py-2.5 text-xs font-bold transition-all sm:text-sm ${
                      trainerTab === "login"
                        ? "bg-[#C8F542] text-[#0A0C0A] shadow-sm"
                        : "text-[#ACB7B4] hover:text-white"
                    }`}
                  >
                    Iniciar Sesión
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTrainerTab("register_trainer");
                      setRegisterError(null);
                    }}
                    className={`flex items-center justify-center gap-1.5 rounded-full px-3 py-2.5 text-xs font-bold transition-all sm:text-sm ${
                      trainerTab === "register_trainer"
                        ? "bg-[#C8F542] text-[#0A0C0A] shadow-sm"
                        : "text-[#ACB7B4] hover:text-white"
                    }`}
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Crear cuenta
                  </button>
                </div>

                {trainerTab === "login" ? (
                  <form onSubmit={handleLoginSubmit} className="space-y-4">
                    <div>
                      <h2 className="text-2xl font-bold tracking-tight text-white">
                        Portal de Entrenador
                      </h2>
                      <p className="mt-1 text-xs text-[#ACB7B4]">
                        Ingresá con tu cuenta de profesor para gestionar alumnos
                        y rutinas.
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="login-email"
                        className="block text-xs font-medium text-[#ACB7B4]"
                      >
                        Correo electrónico
                      </label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#85928E]" />
                        <input
                          id="login-email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="ernesto@kiloapp.fit"
                          className="w-full rounded-2xl border border-white/[0.12] bg-[#0A0C0A] py-3.5 pl-11 pr-4 text-sm text-white placeholder-[#525852] outline-none transition-colors focus:border-[#C8F542]"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="login-password"
                        className="block text-xs font-medium text-[#ACB7B4]"
                      >
                        Contraseña
                      </label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#85928E]" />
                        <input
                          id="login-password"
                          type={showPassword ? "text" : "password"}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full rounded-2xl border border-white/[0.12] bg-[#0A0C0A] py-3.5 pl-11 pr-12 text-sm text-white placeholder-[#525852] outline-none transition-colors focus:border-[#C8F542]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-[#85928E] hover:text-white"
                          aria-label={
                            showPassword
                              ? "Ocultar contraseña"
                              : "Mostrar contraseña"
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

                    {loginError && (
                      <p className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
                        {loginError}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="group flex h-14 w-full items-center justify-between rounded-full bg-[#C8F542] pl-6 pr-2 text-sm font-bold text-[#0A0C0A] shadow-[0_8px_28px_rgba(200,245,66,0.22)] transition-all hover:bg-[#B7E632]"
                    >
                      <span>Ingresar como Profesor</span>
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0A0C0A] text-[#C8F542] transition-transform group-hover:translate-x-0.5">
                        <ArrowRight className="h-4 w-4" />
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleTrainerQuickFill}
                      className="flex w-full items-center justify-center gap-2 rounded-full border border-white/[0.12] bg-[#0A0C0A] px-4 py-2.5 text-xs font-semibold text-[#F7F9F5] transition-colors hover:border-[#C8F542]/60 hover:text-[#C8F542]"
                    >
                      <Dumbbell className="h-3.5 w-3.5 text-[#C8F542]" />
                      Autocompletar profesor demo (ernesto@kiloapp.fit)
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                    <div>
                      <h2 className="text-2xl font-bold tracking-tight text-white">
                        Alta de Entrenador
                      </h2>
                      <p className="mt-1 text-xs text-[#ACB7B4]">
                        Creá tu espacio B2B para gestionar alumnos, rutinas y
                        progresos.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <label className="block text-xs font-medium text-[#ACB7B4]">
                          Nombre completo
                        </label>
                        <input
                          type="text"
                          value={trainerName}
                          onChange={(e) => setTrainerName(e.target.value)}
                          placeholder="Ej: Laura Méndez"
                          className="w-full rounded-2xl border border-white/[0.12] bg-[#0A0C0A] px-4 py-3 text-sm text-white placeholder-[#525852] outline-none focus:border-[#C8F542]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-xs font-medium text-[#ACB7B4]">
                          Estudio / Marca
                        </label>
                        <input
                          type="text"
                          value={studioName}
                          onChange={(e) => setStudioName(e.target.value)}
                          placeholder="Ej: Apex Coaching"
                          className="w-full rounded-2xl border border-white/[0.12] bg-[#0A0C0A] px-4 py-3 text-sm text-white placeholder-[#525852] outline-none focus:border-[#C8F542]"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-[#ACB7B4]">
                        Especialidad principal
                      </label>
                      <input
                        type="text"
                        value={specialty}
                        onChange={(e) => setSpecialty(e.target.value)}
                        placeholder="Ej: Fuerza, Hipertrofia o Running"
                        className="w-full rounded-2xl border border-white/[0.12] bg-[#0A0C0A] px-4 py-3 text-sm text-white placeholder-[#525852] outline-none focus:border-[#C8F542]"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-[#ACB7B4]">
                        Email profesional
                      </label>
                      <input
                        type="email"
                        value={registerEmail}
                        onChange={(e) => setRegisterEmail(e.target.value)}
                        placeholder="coach@tumarca.com"
                        className="w-full rounded-2xl border border-white/[0.12] bg-[#0A0C0A] px-4 py-3 text-sm text-white placeholder-[#525852] outline-none focus:border-[#C8F542]"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-[#ACB7B4]">
                        Contraseña
                      </label>
                      <input
                        type="password"
                        value={registerPassword}
                        onChange={(e) => setRegisterPassword(e.target.value)}
                        placeholder="Mínimo 4 caracteres"
                        className="w-full rounded-2xl border border-white/[0.12] bg-[#0A0C0A] px-4 py-3 text-sm text-white placeholder-[#525852] outline-none focus:border-[#C8F542]"
                      />
                    </div>

                    {registerError && (
                      <p className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
                        {registerError}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="group flex h-14 w-full items-center justify-between rounded-full bg-[#C8F542] pl-6 pr-2 text-sm font-bold text-[#0A0C0A] shadow-[0_8px_28px_rgba(200,245,66,0.22)] transition-all hover:bg-[#B7E632]"
                    >
                      <span>Crear cuenta de Entrenador</span>
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0A0C0A] text-[#C8F542]">
                        <ArrowRight className="h-4 w-4" />
                      </span>
                    </button>
                  </form>
                )}

                <div className="mt-5 border-t border-white/[0.12] pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setEntryMode("student");
                      setLoginError(null);
                      setRegisterError(null);
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-full border border-white/[0.12] bg-[#0A0C0A] px-4 py-2.5 text-xs font-semibold text-[#ACB7B4] transition-colors hover:border-[#C8F542]/50 hover:text-white"
                  >
                    <ArrowLeft className="h-3.5 w-3.5 text-[#C8F542]" />
                    Volver a ingresar como alumno con código
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#0A0C0A] text-sm text-[#ACB7B4]">
          Cargando KiloApp...
        </div>
      }
    >
      <LoginPageContent />
    </Suspense>
  );
}

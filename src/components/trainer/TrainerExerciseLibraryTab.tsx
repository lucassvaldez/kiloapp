"use client";

import React, { useMemo, useState } from "react";
import {
  Dumbbell,
  Globe,
  PlayCircle,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Video,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { MuscleGroupGraphic } from "@/components/shared/MuscleGroupGraphic";
import { MUSCLE_GROUPS } from "@/data/mockData";
import { getYouTubeEmbedUrl, isValidYouTubeUrl } from "@/lib/youtube";
import { MuscleGroup } from "@/types";

type ScopeFilter = "all" | "global" | "trainer";
type BodyZoneKey = "all" | "upper" | "lower" | "core_cardio";

const BODY_ZONES: {
  key: BodyZoneKey;
  label: string;
  groups: MuscleGroup[];
}[] = [
  { key: "all", label: "Todos", groups: [] },
  {
    key: "upper",
    label: "Tren Superior",
    groups: ["Pecho", "Espalda", "Hombros", "Bíceps", "Tríceps"],
  },
  {
    key: "lower",
    label: "Tren Inferior",
    groups: ["Cuádriceps", "Isquiotibiales", "Glúteos", "Gemelos"],
  },
  {
    key: "core_cardio",
    label: "Core y Cardio",
    groups: ["Abdomen", "Cardio"],
  },
];

export function TrainerExerciseLibraryTab() {
  const { activeTrainer, exercises, addExercise, deleteExercise } = useApp();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedZone, setSelectedZone] = useState<BodyZoneKey>("all");
  const [selectedGroup, setSelectedGroup] = useState<MuscleGroup | "all">(
    "all"
  );
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>("all");
  const [openVideoIds, setOpenVideoIds] = useState<Record<string, boolean>>({});

  // Modal nuevo ejercicio propio
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [exName, setExName] = useState("");
  const [exGroup, setExGroup] = useState<MuscleGroup>("Pecho");
  const [exEquipment, setExEquipment] = useState("");
  const [exYoutubeUrl, setExYoutubeUrl] = useState("");
  const [exNotes, setExNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const visibleExercises = useMemo(() => {
    return exercises.filter(
      (ex) =>
        ex.scope === "global" ||
        ex.createdByTrainerId === activeTrainer?.id ||
        ex.createdByTrainerId === "trainer-1"
    );
  }, [exercises, activeTrainer]);

  const scopeFilteredExercises = useMemo(() => {
    if (scopeFilter === "all") return visibleExercises;
    return visibleExercises.filter((ex) => ex.scope === scopeFilter);
  }, [visibleExercises, scopeFilter]);

  const zoneCounts = useMemo(() => {
    const counts: Record<BodyZoneKey, number> = {
      all: scopeFilteredExercises.length,
      upper: 0,
      lower: 0,
      core_cardio: 0,
    };
    for (const ex of scopeFilteredExercises) {
      if (BODY_ZONES[1].groups.includes(ex.muscleGroup)) counts.upper += 1;
      else if (BODY_ZONES[2].groups.includes(ex.muscleGroup)) counts.lower += 1;
      else if (BODY_ZONES[3].groups.includes(ex.muscleGroup))
        counts.core_cardio += 1;
    }
    return counts;
  }, [scopeFilteredExercises]);

  const groupCounts = useMemo(() => {
    const map = new Map<MuscleGroup, number>();
    for (const ex of scopeFilteredExercises) {
      map.set(ex.muscleGroup, (map.get(ex.muscleGroup) ?? 0) + 1);
    }
    return map;
  }, [scopeFilteredExercises]);

  const activeZoneConfig = useMemo(
    () => BODY_ZONES.find((z) => z.key === selectedZone) ?? BODY_ZONES[0],
    [selectedZone]
  );

  const filteredExercises = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopeFilteredExercises.filter((ex) => {
      if (
        selectedZone !== "all" &&
        !activeZoneConfig.groups.includes(ex.muscleGroup)
      ) {
        return false;
      }
      if (selectedGroup !== "all" && ex.muscleGroup !== selectedGroup) {
        return false;
      }
      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        ex.muscleGroup.toLowerCase().includes(q) ||
        (ex.equipment?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [
    scopeFilteredExercises,
    searchQuery,
    selectedZone,
    activeZoneConfig,
    selectedGroup,
  ]);

  const handleSelectZone = (zoneKey: BodyZoneKey) => {
    setSelectedZone(zoneKey);
    setSelectedGroup("all");
  };

  const hasActiveFilter =
    Boolean(searchQuery.trim()) ||
    scopeFilter !== "all" ||
    selectedZone !== "all" ||
    selectedGroup !== "all";

  const counts = useMemo(
    () => ({
      total: visibleExercises.length,
      global: visibleExercises.filter((e) => e.scope === "global").length,
      trainer: visibleExercises.filter((e) => e.scope === "trainer").length,
    }),
    [visibleExercises]
  );

  const previewEmbedUrl = useMemo(
    () => getYouTubeEmbedUrl(exYoutubeUrl),
    [exYoutubeUrl]
  );

  const openModal = () => {
    setExName("");
    setExGroup("Pecho");
    setExEquipment("");
    setExYoutubeUrl("");
    setExNotes("");
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleCreateExercise = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!exName.trim()) {
      setFormError("Ingresá el nombre del ejercicio.");
      return;
    }
    if (!isValidYouTubeUrl(exYoutubeUrl)) {
      setFormError(
        "Ingresá una URL válida de YouTube o YouTube Shorts (ej: https://www.youtube.com/watch?v=... o https://youtube.com/shorts/...)."
      );
      return;
    }

    addExercise({
      name: exName,
      muscleGroup: exGroup,
      youtubeUrl: exYoutubeUrl,
      scope: "trainer",
      equipment: exEquipment,
      notes: exNotes,
    });
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Encabezado con jerarquía clara + Botón CTA estilo Nuevo Alumno */}
      <div className="space-y-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#C8F542]">
            Catálogo de Ejercicios
          </p>
          <div className="mt-0.5 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Biblioteca de Ejercicios
            </h1>
            <span className="tabular-nums rounded-full border border-white/[0.12] bg-[#1E2424] px-3 py-1 text-xs font-bold text-white">
              {filteredExercises.length}{" "}
              <span className="font-medium text-[#85928E]">
                / {counts.total}
              </span>
            </span>
          </div>
          <p className="mt-1 text-xs text-[#ACB7B4] sm:text-sm">
            {counts.global} globales · {counts.trainer} propios · Solo enlaces
            de YouTube / Shorts.
          </p>
        </div>

        <button
          type="button"
          onClick={openModal}
          className="group flex h-14 w-full items-center justify-between rounded-full bg-[#C8F542] pl-5 pr-2 text-base font-extrabold text-[#0A0C0A] shadow-[0_8px_28px_rgba(200,245,66,0.22)] transition-all hover:bg-[#B7E632] active:scale-[0.99]"
        >
          <span className="inline-flex items-center gap-2.5">
            <Dumbbell className="h-5 w-5 shrink-0 stroke-[2.4]" />
            Nuevo Ejercicio Propio
          </span>
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0A0C0A] text-[#C8F542] transition-transform group-hover:scale-105">
            <Plus className="h-5 w-5 stroke-[2.5]" />
          </span>
        </button>
      </div>

      {/* Buscador + Origen + Filtros jerárquicos en 2 niveles */}
      <div className="space-y-3 rounded-[24px] border border-white/[0.12] bg-[#1E2424] p-3.5 sm:p-4">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#85928E]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar ejercicio o equipo..."
              className="h-11 w-full rounded-full border border-white/[0.12] bg-[#0A0C0A] py-2.5 pl-10 pr-9 text-sm text-white placeholder-[#525852] outline-none transition-colors focus:border-[#C8F542]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Limpiar búsqueda"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#85928E] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-1 rounded-full border border-white/[0.12] bg-[#0A0C0A] p-1.5 lg:w-auto lg:shrink-0">
            {(
              [
                { key: "all", label: `Todos (${counts.total})` },
                { key: "global", label: `Globales (${counts.global})` },
                { key: "trainer", label: `Propios (${counts.trainer})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setScopeFilter(opt.key)}
                className={`min-h-10 whitespace-nowrap rounded-full px-3 py-2 text-center text-xs font-bold transition-colors ${
                  scopeFilter === opt.key
                    ? "bg-[#C8F542] text-[#0A0C0A]"
                    : "text-[#ACB7B4] hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Nivel 1: Zonas Corporales */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {BODY_ZONES.map((zone) => {
            const isSelected = selectedZone === zone.key;
            const count = zoneCounts[zone.key];
            return (
              <button
                key={zone.key}
                type="button"
                onClick={() => handleSelectZone(zone.key)}
                className={`flex min-h-10 items-center justify-between gap-2 rounded-full px-3.5 py-2.5 text-xs font-bold transition-colors ${
                  isSelected
                    ? "bg-[#C8F542] text-[#0A0C0A]"
                    : "border border-white/[0.12] bg-[#0A0C0A] text-[#ACB7B4] hover:text-white"
                }`}
              >
                <span className="truncate">{zone.label}</span>
                <span
                  className={`tabular-nums rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                    isSelected
                      ? "bg-[#0A0C0A]/15 text-[#0A0C0A]"
                      : "bg-[#1E2424] text-[#85928E]"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Nivel 2: Músculo específico (progresivo según zona elegida) */}
        {selectedZone !== "all" && (
          <div className="space-y-2 rounded-2xl border border-white/[0.06] bg-[#0A0C0A] p-2.5">
            <p className="px-1 text-[10px] font-bold uppercase tracking-wider text-[#85928E]">
              Músculo específico
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedGroup("all")}
                className={`min-h-9 rounded-full px-3.5 py-2 text-xs font-bold transition-colors ${
                  selectedGroup === "all"
                    ? "border border-[#C8F542]/45 bg-[#C8F542]/20 text-[#C8F542]"
                    : "border border-white/[0.12] bg-[#1E2424] text-[#ACB7B4] hover:text-white"
                }`}
              >
                Todos ({zoneCounts[selectedZone]})
              </button>
              {activeZoneConfig.groups.map((group) => {
                const count = groupCounts.get(group) ?? 0;
                const isSelected = selectedGroup === group;
                return (
                  <button
                    key={group}
                    type="button"
                    onClick={() => setSelectedGroup(group)}
                    className={`min-h-9 rounded-full px-3.5 py-2 text-xs font-bold transition-colors ${
                      isSelected
                        ? "border border-[#C8F542]/45 bg-[#C8F542]/20 text-[#C8F542]"
                        : "border border-white/[0.12] bg-[#1E2424] text-[#ACB7B4] hover:text-white"
                    }`}
                  >
                    {group} ({count})
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Grilla de Ejercicios */}
      {filteredExercises.length === 0 ? (
        <div className="rounded-[24px] border border-white/[0.12] bg-[#1E2424] p-10 text-center">
          <Dumbbell className="mx-auto mb-2.5 h-8 w-8 text-[#85928E]" />
          <p className="text-sm font-bold text-white">
            No hay ejercicios que coincidan con el filtro
          </p>
          <p className="mt-1 text-xs text-[#ACB7B4]">
            Probá limpiando los filtros o agregá un nuevo ejercicio propio.
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setScopeFilter("all");
                setSelectedZone("all");
                setSelectedGroup("all");
              }}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#C8F542] px-4 py-2 text-xs font-bold text-[#0A0C0A] hover:bg-[#B7E632]"
            >
              Limpiar filtros
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredExercises.map((ex) => {
            const isVideoOpen = Boolean(openVideoIds[ex.id]);
            const embedUrl = getYouTubeEmbedUrl(ex.youtubeUrl);

            return (
              <article
                key={ex.id}
                className="flex flex-col justify-between rounded-[24px] border border-white/[0.12] bg-[#1E2424] p-4 transition-colors hover:border-white/15 sm:p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full border border-white/[0.12] bg-[#0A0C0A] px-2.5 py-0.5 text-[11px] font-semibold text-[#F7F9F5]">
                      {ex.muscleGroup}
                    </span>

                    {ex.scope === "global" ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-white/[0.12] bg-[#0A0C0A] px-2.5 py-0.5 text-[11px] font-medium text-[#ACB7B4]">
                        <Globe className="h-3 w-3" />
                        Global
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#C8F542]/30 bg-[#C8F542]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#C8F542]">
                        <Sparkles className="h-3 w-3" />
                        Propio
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex items-start gap-3">
                    <MuscleGroupGraphic
                      muscleGroup={ex.muscleGroup}
                      size="sm"
                      className="shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <h2 className="text-base font-extrabold leading-snug text-white">
                        {ex.name}
                      </h2>

                      {ex.equipment && (
                        <p className="mt-1 text-xs font-semibold text-[#C8F542]">
                          {ex.equipment}
                        </p>
                      )}
                    </div>
                  </div>

                  {ex.notes && (
                    <p className="mt-3 rounded-2xl border border-white/[0.06] bg-[#0A0C0A] px-3.5 py-2.5 text-xs leading-relaxed text-[#ACB7B4]">
                      {ex.notes}
                    </p>
                  )}

                  {isVideoOpen && embedUrl && (
                    <div className="mt-3 aspect-video overflow-hidden rounded-2xl border border-white/[0.12] bg-black">
                      <iframe
                        src={embedUrl}
                        title={ex.name}
                        className="h-full w-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-white/[0.12] pt-3.5">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenVideoIds((prev) => ({
                        ...prev,
                        [ex.id]: !prev[ex.id],
                      }))
                    }
                    className={`flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border text-xs font-bold transition-colors ${
                      isVideoOpen
                        ? "border-[#C8F542] bg-[#C8F542]/15 text-[#C8F542]"
                        : "border-white/[0.12] bg-[#0A0C0A] text-[#F7F9F5] hover:border-[#C8F542]/50"
                    }`}
                  >
                    <PlayCircle className="h-4 w-4 text-[#C8F542]" />
                    {isVideoOpen ? "Ocultar video" : "Ver video YouTube"}
                  </button>

                  {ex.scope === "trainer" && (
                    <button
                      type="button"
                      onClick={() => deleteExercise(ex.id)}
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.12] bg-[#0A0C0A] text-[#85928E] transition-colors hover:border-red-500/40 hover:text-red-400"
                      title="Eliminar ejercicio propio"
                      aria-label={`Eliminar ${ex.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Crear Nuevo Ejercicio Propio */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="animate-kilo-fade-up max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-white/[0.12] bg-[#1E2424] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.12] pb-4">
              <div>
                <h2 className="text-lg font-bold text-white">
                  Nuevo Ejercicio Propio
                </h2>
                <p className="text-xs text-[#ACB7B4]">
                  Solo disponible para tu estudio. Video vía URL de YouTube o
                  Shorts.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-xl p-1.5 text-[#ACB7B4] hover:bg-[#272F2F] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateExercise} className="mt-5 space-y-4">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#ACB7B4]">
                  Nombre del ejercicio *
                </label>
                <input
                  type="text"
                  value={exName}
                  onChange={(e) => setExName(e.target.value)}
                  placeholder="Ej: Remo Gironda en Polea Baja"
                  className="w-full rounded-xl border border-white/[0.12] bg-[#0A0C0A] px-3.5 py-2.5 text-sm text-white placeholder-[#52525B] outline-none focus:border-[#C8F542]"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#ACB7B4]">
                    Grupo Muscular *
                  </label>
                  <select
                    value={exGroup}
                    onChange={(e) => setExGroup(e.target.value as MuscleGroup)}
                    className="w-full rounded-xl border border-white/[0.12] bg-[#0A0C0A] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#C8F542]"
                  >
                    {MUSCLE_GROUPS.map((group) => (
                      <option key={group} value={group}>
                        {group}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#ACB7B4]">
                    Equipamiento
                  </label>
                  <input
                    type="text"
                    value={exEquipment}
                    onChange={(e) => setExEquipment(e.target.value)}
                    placeholder="Ej: Polea / Agarre V"
                    className="w-full rounded-xl border border-white/[0.12] bg-[#0A0C0A] px-3.5 py-2.5 text-sm text-white placeholder-[#52525B] outline-none focus:border-[#C8F542]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="flex items-center gap-1.5 text-xs font-medium text-[#ACB7B4]">
                  <Video className="h-3.5 w-3.5 text-[#C8F542]" />
                  URL de YouTube o YouTube Shorts *
                </label>
                <input
                  type="url"
                  value={exYoutubeUrl}
                  onChange={(e) => setExYoutubeUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=... o /shorts/..."
                  className="w-full rounded-xl border border-white/[0.12] bg-[#0A0C0A] px-3.5 py-2.5 text-sm text-white placeholder-[#52525B] outline-none focus:border-[#C8F542]"
                />
                <p className="text-[11px] text-[#85928E]">
                  Sin subida de archivos de video: pegá el link directo de
                  YouTube.
                </p>
              </div>

              {previewEmbedUrl && (
                <div className="overflow-hidden rounded-xl border border-[#C8F542]/40 bg-black">
                  <div className="aspect-video w-full">
                    <iframe
                      src={previewEmbedUrl}
                      title="Preview YouTube"
                      className="h-full w-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#ACB7B4]">
                  Indicaciones técnicas
                </label>
                <textarea
                  rows={2}
                  value={exNotes}
                  onChange={(e) => setExNotes(e.target.value)}
                  placeholder="Tips posturales o tempo sugerido..."
                  className="w-full rounded-xl border border-white/[0.12] bg-[#0A0C0A] p-3 text-sm text-white placeholder-[#52525B] outline-none focus:border-[#C8F542]"
                />
              </div>

              {formError && (
                <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                  {formError}
                </p>
              )}

              <div className="grid w-full grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex h-11 w-full items-center justify-center gap-1.5 rounded-full border border-white/[0.12] bg-[#0A0C0A] px-3 text-xs font-bold text-[#ACB7B4] transition-all hover:border-white/25 hover:text-white active:scale-[0.98] sm:text-sm"
                >
                  <span className="truncate">Cancelar</span>
                </button>
                <button
                  type="submit"
                  className="flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-[#C8F542] px-3 text-xs font-extrabold text-[#0A0C0A] shadow-[0_6px_18px_rgba(200,245,66,0.2)] transition-all hover:bg-[#B7E632] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
                >
                  <Plus className="h-4 w-4 shrink-0" />
                  <span className="truncate">Guardar Ejercicio</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

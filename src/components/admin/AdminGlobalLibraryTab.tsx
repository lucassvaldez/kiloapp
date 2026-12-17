"use client";

import React, { useMemo, useState } from "react";
import {
  Database,
  Globe,
  Pencil,
  PlayCircle,
  Plus,
  Search,
  Trash2,
  Video,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { MuscleGroupGraphic } from "@/components/shared/MuscleGroupGraphic";
import { MUSCLE_GROUPS } from "@/data/mockData";
import { getYouTubeEmbedUrl, isValidYouTubeUrl } from "@/lib/youtube";
import { Exercise, MuscleGroup } from "@/types";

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

export function AdminGlobalLibraryTab() {
  const { exercises, addExercise, updateExercise, deleteExercise } = useApp();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedZone, setSelectedZone] = useState<BodyZoneKey>("all");
  const [selectedGroup, setSelectedGroup] = useState<MuscleGroup | "all">(
    "all"
  );
  const [openVideoIds, setOpenVideoIds] = useState<Record<string, boolean>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Modal Crear / Editar Ejercicio Global
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExerciseId, setEditingExerciseId] = useState<string | null>(
    null
  );
  const [exName, setExName] = useState("");
  const [exGroup, setExGroup] = useState<MuscleGroup>("Pecho");
  const [exEquipment, setExEquipment] = useState("");
  const [exYoutubeUrl, setExYoutubeUrl] = useState("");
  const [exNotes, setExNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const globalExercises = useMemo(
    () => exercises.filter((e) => e.scope === "global"),
    [exercises]
  );

  const zoneCounts = useMemo(() => {
    const counts: Record<BodyZoneKey, number> = {
      all: globalExercises.length,
      upper: 0,
      lower: 0,
      core_cardio: 0,
    };
    for (const ex of globalExercises) {
      if (BODY_ZONES[1].groups.includes(ex.muscleGroup)) counts.upper += 1;
      else if (BODY_ZONES[2].groups.includes(ex.muscleGroup)) counts.lower += 1;
      else if (BODY_ZONES[3].groups.includes(ex.muscleGroup))
        counts.core_cardio += 1;
    }
    return counts;
  }, [globalExercises]);

  const groupCounts = useMemo(() => {
    const map = new Map<MuscleGroup, number>();
    for (const ex of globalExercises) {
      map.set(ex.muscleGroup, (map.get(ex.muscleGroup) ?? 0) + 1);
    }
    return map;
  }, [globalExercises]);

  const activeZoneConfig = useMemo(
    () => BODY_ZONES.find((z) => z.key === selectedZone) ?? BODY_ZONES[0],
    [selectedZone]
  );

  const filteredExercises = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return globalExercises.filter((ex) => {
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
    globalExercises,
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
    selectedZone !== "all" ||
    selectedGroup !== "all";

  const previewEmbedUrl = useMemo(
    () => getYouTubeEmbedUrl(exYoutubeUrl),
    [exYoutubeUrl]
  );

  const openCreateModal = () => {
    setEditingExerciseId(null);
    setExName("");
    setExGroup("Pecho");
    setExEquipment("");
    setExYoutubeUrl("");
    setExNotes("");
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (ex: Exercise) => {
    setEditingExerciseId(ex.id);
    setExName(ex.name);
    setExGroup(ex.muscleGroup);
    setExEquipment(ex.equipment ?? "");
    setExYoutubeUrl(ex.youtubeUrl);
    setExNotes(ex.notes ?? "");
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!exName.trim()) {
      setFormError("Ingresá el nombre del ejercicio global.");
      return;
    }
    if (!isValidYouTubeUrl(exYoutubeUrl)) {
      setFormError(
        "Ingresá una URL válida de YouTube o YouTube Shorts (sin subida de archivos)."
      );
      return;
    }

    if (editingExerciseId) {
      updateExercise(editingExerciseId, {
        name: exName.trim(),
        muscleGroup: exGroup,
        youtubeUrl: exYoutubeUrl.trim(),
        equipment: exEquipment.trim() || undefined,
        notes: exNotes.trim() || undefined,
      });
    } else {
      addExercise({
        name: exName,
        muscleGroup: exGroup,
        youtubeUrl: exYoutubeUrl,
        scope: "global",
        equipment: exEquipment,
        notes: exNotes,
      });
    }

    setIsModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Encabezado con jerarquía clara */}
      <div className="space-y-3.5 sm:flex sm:items-end sm:justify-between sm:gap-4 sm:space-y-0">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#C8F542]">
            Catálogo de Plataforma
          </p>
          <div className="mt-0.5 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Biblioteca Base Global
            </h1>
            <span className="tabular-nums rounded-full border border-white/[0.12] bg-[#1E2424] px-3 py-1 text-xs font-bold text-white">
              {filteredExercises.length}{" "}
              <span className="font-medium text-[#85928E]">
                / {globalExercises.length}
              </span>
            </span>
          </div>
          <p className="mt-1 text-xs text-[#ACB7B4] sm:text-sm">
            Ejercicios precargados visibles para todos los entrenadores.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-full bg-[#C8F542] px-5 text-sm font-extrabold text-[#0A0C0A] shadow-[0_8px_24px_rgba(200,245,66,0.2)] transition-colors hover:bg-[#B7E632] sm:w-auto"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          Nuevo Ejercicio Global
        </button>
      </div>

      {/* Buscador + Filtros jerárquicos en 2 niveles */}
      <div className="space-y-3 rounded-[24px] border border-white/[0.12] bg-[#1E2424] p-3.5 sm:p-4">
        <div className="relative">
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

        {/* Nivel 1: Filtro por Parte del Cuerpo */}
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

        {/* Nivel 2: Músculo específico (progresivo según parte elegida) */}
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
                    ? "bg-[#C8F542]/20 text-[#C8F542] border border-[#C8F542]/45"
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
                        ? "bg-[#C8F542]/20 text-[#C8F542] border border-[#C8F542]/45"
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

      {/* Grilla de ejercicios globales */}
      {filteredExercises.length === 0 ? (
        <div className="rounded-[24px] border border-white/[0.12] bg-[#1E2424] p-10 text-center">
          <Database className="mx-auto mb-2.5 h-8 w-8 text-[#85928E]" />
          <p className="text-sm font-bold text-white">
            No hay ejercicios globales en este filtro
          </p>
          <p className="mt-1 text-xs text-[#ACB7B4]">
            Probá limpiando los filtros o creá un nuevo ejercicio para este
            grupo muscular.
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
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
            const isConfirmingDelete = confirmDeleteId === ex.id;

            return (
              <article
                key={ex.id}
                className="flex flex-col justify-between rounded-[24px] border border-white/[0.12] bg-[#1E2424] p-4 sm:p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full border border-white/[0.12] bg-[#0A0C0A] px-2.5 py-0.5 text-[11px] font-semibold text-[#F7F9F5]">
                      {ex.muscleGroup}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#C8F542]/30 bg-[#C8F542]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#C8F542]">
                      <Globe className="h-3 w-3" />
                      Base Global
                    </span>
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

                <div className="mt-4 border-t border-white/[0.12] pt-3.5">
                  {isConfirmingDelete ? (
                    <div className="flex items-center justify-between gap-2 rounded-full border border-red-500/35 bg-red-500/10 px-3.5 py-2 text-xs">
                      <span className="font-medium text-red-200">
                        ¿Eliminar global?
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-full bg-[#1E2424] px-3 py-1 font-semibold text-white"
                        >
                          No
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            deleteExercise(ex.id);
                            setConfirmDeleteId(null);
                          }}
                          className="rounded-full bg-red-500 px-3 py-1 font-bold text-white"
                        >
                          Sí, borrar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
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
                        {isVideoOpen ? "Ocultar" : "Ver video"}
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditModal(ex)}
                        className="flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.12] bg-[#0A0C0A] text-[#ACB7B4] transition-colors hover:border-[#C8F542]/50 hover:text-white"
                        title="Editar ejercicio global"
                        aria-label={`Editar ${ex.name}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(ex.id)}
                        className="flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.12] bg-[#0A0C0A] text-[#85928E] transition-colors hover:border-red-500/40 hover:text-red-400"
                        title="Eliminar ejercicio global"
                        aria-label={`Eliminar ${ex.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Crear / Editar Ejercicio Global */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="animate-kilo-fade-up max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-white/[0.12] bg-[#1E2424] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.12] pb-4">
              <div>
                <h2 className="text-lg font-bold text-white">
                  {editingExerciseId
                    ? "Editar Ejercicio Global"
                    : "Nuevo Ejercicio Global"}
                </h2>
                <p className="text-xs text-[#ACB7B4]">
                  Visible para todos los entrenadores. Video únicamente vía URL
                  de YouTube / Shorts.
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

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#ACB7B4]">
                  Nombre del ejercicio *
                </label>
                <input
                  type="text"
                  value={exName}
                  onChange={(e) => setExName(e.target.value)}
                  placeholder="Ej: Peso Muerto Convencional"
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
                    placeholder="Ej: Barra Olímpica"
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
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full rounded-xl border border-white/[0.12] bg-[#0A0C0A] px-3.5 py-2.5 text-sm text-white placeholder-[#52525B] outline-none focus:border-[#C8F542]"
                />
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
                  Notas técnicas de ejecución
                </label>
                <textarea
                  rows={2}
                  value={exNotes}
                  onChange={(e) => setExNotes(e.target.value)}
                  placeholder="Indicaciones base para alumnos y entrenadores..."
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
                  <span className="truncate">
                    {editingExerciseId ? "Guardar Cambios" : "Crear Ejercicio"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/** Spiegelt die Tabelle public.muscle_groups (fest vorbefüllt). */
export const MUSCLE_GROUPS = [
  { id: "chest", name: "Brust", short: "Br", color: "#EF4444" },
  { id: "back", name: "Rücken", short: "Rü", color: "#3B82F6" },
  { id: "shoulders", name: "Schultern", short: "Sc", color: "#F97316" },
  { id: "biceps", name: "Bizeps", short: "Bi", color: "#A855F7" },
  { id: "triceps", name: "Trizeps", short: "Tr", color: "#EC4899" },
  { id: "forearms", name: "Unterarme", short: "Ua", color: "#78716C" },
  { id: "quads", name: "Quadrizeps", short: "Qu", color: "#22C55E" },
  { id: "hamstrings", name: "Beinbeuger", short: "Bb", color: "#14B8A6" },
  { id: "glutes", name: "Gesäß", short: "Gs", color: "#EAB308" },
  { id: "calves", name: "Waden", short: "Wa", color: "#84CC16" },
  { id: "abs", name: "Bauch", short: "Ba", color: "#06B6D4" },
] as const;

export type MuscleGroup = (typeof MUSCLE_GROUPS)[number];

export function muscle(id: string): MuscleGroup {
  return MUSCLE_GROUPS.find((m) => m.id === id) ?? MUSCLE_GROUPS[0];
}

export const KIND_LABEL = { compound: "Compound", isolation: "Iso" } as const;

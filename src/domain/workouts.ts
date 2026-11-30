import type { WorkoutType } from "@/domain/types";
import type { Locale } from "@/i18n/types";

const LEGACY_STRENGTH_WORKOUT_TYPES = new Set(["strengthA", "strengthB"]);
const WORKOUT_LABELS: Record<Locale, Record<WorkoutType, string>> = {
  no: {
    strength: "Styrkeøkt",
    walk: "Gåtur",
    stretch: "Tøying",
    interval: "Tabata/intervalløkt"
  },
  en: {
    strength: "Strength workout",
    walk: "Walk",
    stretch: "Stretching",
    interval: "Tabata/interval session"
  }
};

export function isWorkoutType(value: string): value is WorkoutType {
  return value === "strength" || value === "walk" || value === "stretch" || value === "interval";
}

export function normalizeWorkoutType(value: string): WorkoutType | undefined {
  if (isWorkoutType(value)) {
    return value;
  }

  if (LEGACY_STRENGTH_WORKOUT_TYPES.has(value)) {
    return "strength";
  }

  return undefined;
}

export function formatWorkoutType(type: WorkoutType, locale: Locale = "no"): string {
  return WORKOUT_LABELS[locale][type];
}

import { describe, expect, it } from "vitest";
import { formatWorkoutType, normalizeWorkoutType } from "@/domain/workouts";

describe("workout helpers", () => {
  it("normalizes legacy strength workout types", () => {
    expect(normalizeWorkoutType("strengthA")).toBe("strength");
    expect(normalizeWorkoutType("strengthB")).toBe("strength");
    expect(normalizeWorkoutType("strength")).toBe("strength");
    expect(normalizeWorkoutType("walk")).toBe("walk");
    expect(normalizeWorkoutType("stretch")).toBe("stretch");
    expect(normalizeWorkoutType("interval")).toBe("interval");
  });

  it("returns undefined for unknown workout types", () => {
    expect(normalizeWorkoutType("run")).toBeUndefined();
    expect(normalizeWorkoutType("")).toBeUndefined();
  });

  it("formats workout labels in Norwegian", () => {
    expect(formatWorkoutType("strength")).toBe("Styrkeøkt");
    expect(formatWorkoutType("walk")).toBe("Gåtur");
    expect(formatWorkoutType("stretch")).toBe("Tøying");
    expect(formatWorkoutType("interval")).toBe("Tabata/intervalløkt");
  });

  it("formats workout labels in English", () => {
    expect(formatWorkoutType("strength", "en")).toBe("Strength workout");
    expect(formatWorkoutType("walk", "en")).toBe("Walk");
    expect(formatWorkoutType("stretch", "en")).toBe("Stretching");
    expect(formatWorkoutType("interval", "en")).toBe("Tabata/interval session");
  });
});

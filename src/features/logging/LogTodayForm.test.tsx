import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dailyLogsRepo } from "@/data/repositories/dailyLogsRepo";
import { workoutLogsRepo } from "@/data/repositories/workoutLogsRepo";
import { LogTodayForm } from "@/features/logging/LogTodayForm";

vi.mock("@/data/repositories/dailyLogsRepo", () => ({
  dailyLogsRepo: {
    get: vi.fn(),
    upsert: vi.fn()
  }
}));

vi.mock("@/data/repositories/workoutLogsRepo", () => ({
  workoutLogsRepo: {
    listByDate: vi.fn(),
    upsert: vi.fn(),
    delete: vi.fn()
  }
}));

describe("LogTodayForm timed workouts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(dailyLogsRepo.get).mockResolvedValue(undefined);
    vi.mocked(dailyLogsRepo.upsert).mockResolvedValue(undefined);
    vi.mocked(workoutLogsRepo.listByDate).mockResolvedValue([]);
    vi.mocked(workoutLogsRepo.upsert).mockResolvedValueOnce(1).mockResolvedValueOnce(2);
  });

  afterEach(() => {
    cleanup();
  });

  it("logs stretching and interval sessions with valid manually entered durations", async () => {
    render(<LogTodayForm />);

    const stretchDuration = screen.getByLabelText("Tøying, varighet (minutter)");
    const addStretch = screen.getByRole("button", { name: "+ Logg tøying" });
    fireEvent.change(stretchDuration, { target: { value: "301" } });
    expect(addStretch).toBeDisabled();

    fireEvent.change(stretchDuration, { target: { value: "15" } });
    fireEvent.click(addStretch);
    fireEvent.change(screen.getByLabelText("Tabata/intervall, varighet (minutter)"), {
      target: { value: "20" }
    });
    fireEvent.click(screen.getByRole("button", { name: "+ Logg Tabata/intervall" }));

    await waitFor(() => {
      expect(workoutLogsRepo.upsert).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({ type: "stretch", durationMin: 15 })
      );
      expect(workoutLogsRepo.upsert).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({ type: "interval", durationMin: 20 })
      );
    });
  });
});

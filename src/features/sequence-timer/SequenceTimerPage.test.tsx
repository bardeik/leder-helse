import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SequenceTimerPage } from "./SequenceTimerPage";
import { useSequenceTimer } from "./hooks/useSequenceTimer";

vi.mock("./hooks/useSequenceTimer", () => ({ useSequenceTimer: vi.fn() }));

describe("SequenceTimerPage", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("builds adjustable Tabata with no final rest and rejects invalid settings", () => {
    const start = vi.fn();
    vi.mocked(useSequenceTimer).mockReturnValue({
      sequence: null,
      state: null,
      running: false,
      muted: false,
      wakeStatus: "inactive",
      audioUnavailable: false,
      start,
      pause: vi.fn(),
      reset: vi.fn(),
      toggleMute: vi.fn()
    });
    render(<SequenceTimerPage />);
    expect(screen.getByLabelText("Arbeid (sekunder)")).toHaveValue(20);
    expect(screen.getByLabelText("Hvile (sekunder)")).toHaveValue(10);
    expect(screen.getByLabelText("Runder")).toHaveValue(8);
    fireEvent.change(screen.getByLabelText("Runder"), { target: { value: "0" } });
    expect(screen.getByRole("button", { name: "Start" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Runder"), { target: { value: "2" } });
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    expect(start.mock.calls[0][0]).toMatchObject({ repetitions: 2, totalDurationMs: 50000, omitFinalRest: true });
  });

  it("builds named stretches with sides and transitions, independently of invalid Tabata input", () => {
    const start = vi.fn();
    vi.mocked(useSequenceTimer).mockReturnValue({
      sequence: null,
      state: null,
      running: false,
      muted: false,
      wakeStatus: "inactive",
      audioUnavailable: false,
      start,
      pause: vi.fn(),
      reset: vi.fn(),
      toggleMute: vi.fn()
    });
    render(<SequenceTimerPage />);
    fireEvent.change(screen.getByLabelText("Runder"), { target: { value: "" } });
    fireEvent.click(screen.getByLabelText("Tøying"));
    expect(screen.getByText("Bakside lår – venstre")).toBeVisible();
    expect(screen.getByText("Bytt øvelse")).toBeVisible();
    fireEvent.change(screen.getByLabelText("Holdetid (sekunder)"), { target: { value: "15" } });
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    const sequence = start.mock.calls[0][0];
    expect(sequence.totalDurationMs).toBe(95000);
    expect(sequence.steps.map((step: { name: string }) => step.name)).toContain("Bakside lår – høyre");
    expect(sequence.steps.at(-1)?.name).toBe("Skuldre – begge sider");
  });
});

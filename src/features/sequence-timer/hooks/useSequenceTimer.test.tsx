import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTimedSequence } from "@/domain/timedSequence";
import { useSequenceTimer } from "./useSequenceTimer";

const sequence = createTimedSequence({
  steps: [
    { name: "work", kind: "activity", durationMs: 2000 },
    { name: "rest", kind: "rest", durationMs: 1000 }
  ],
  repetitions: 2,
  omitFinalRest: true
});

describe("useSequenceTimer", () => {
  const release = vi.fn().mockResolvedValue(undefined);
  const request = vi.fn();
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "performance"] });
    vi.clearAllMocks();
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
    request.mockResolvedValue({ released: false, release, addEventListener: vi.fn() });
    Object.defineProperty(navigator, "wakeLock", { configurable: true, value: { request } });
    vi.stubGlobal("AudioContext", undefined);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    Reflect.deleteProperty(navigator, "wakeLock");
  });

  it("uses active elapsed time, holds the lock while paused, and omits the final rest", async () => {
    const { result, unmount } = renderHook(useSequenceTimer);
    await act(async () => result.current.start(sequence));
    act(() => vi.advanceTimersByTime(2000));
    expect(result.current.state).toMatchObject({ phase: "running", step: { name: "rest" } });
    act(() => result.current.pause());
    act(() => vi.advanceTimersByTime(5000));
    expect(result.current.state?.elapsedMs).toBe(2000);
    expect(release).not.toHaveBeenCalled();
    await act(async () => result.current.start(sequence));
    act(() => vi.advanceTimersByTime(3000));
    expect(result.current.state).toMatchObject({ phase: "complete", elapsedMs: 5000 });
    expect(result.current.running).toBe(false);
    expect(release).toHaveBeenCalledOnce();
    unmount();
  });

  it("pauses when hidden and reacquires the lock without resuming", async () => {
    const { result, unmount } = renderHook(useSequenceTimer);
    await act(async () => result.current.start(sequence));
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    expect(result.current.running).toBe(false);
    expect(release).toHaveBeenCalledOnce();
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
    await act(async () => document.dispatchEvent(new Event("visibilitychange")));
    expect(request).toHaveBeenCalledTimes(2);
    expect(result.current.running).toBe(false);
    unmount();
  });

  it("releases a lock acquired after reset", async () => {
    let resolve: (value: unknown) => void = () => undefined;
    request.mockReturnValue(
      new Promise((done) => {
        resolve = done;
      })
    );
    const { result, unmount } = renderHook(useSequenceTimer);
    act(() => result.current.start(sequence));
    act(() => result.current.reset());
    await act(async () => resolve({ released: false, release, addEventListener: vi.fn() }));
    expect(release).toHaveBeenCalledOnce();
    unmount();
  });

  it("plays transition cues, stops them on hold and respects mute", async () => {
    const stop = vi.fn();
    const tone = vi.fn();
    const context = {
      state: "running",
      currentTime: 0,
      destination: {},
      resume: vi.fn().mockResolvedValue(undefined),
      close: vi.fn().mockResolvedValue(undefined),
      createOscillator: () => ({ frequency: { value: 0 }, connect: vi.fn(), disconnect: vi.fn(), start: tone, stop }),
      createGain: () => ({
        connect: vi.fn(),
        disconnect: vi.fn(),
        gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() }
      })
    };
    vi.stubGlobal("AudioContext", function () {
      return context;
    });
    const { result, unmount } = renderHook(useSequenceTimer);
    await act(async () => result.current.start(sequence));
    expect(tone).toHaveBeenCalledOnce();
    act(() => vi.advanceTimersByTime(2000));
    expect(tone).toHaveBeenCalledTimes(3);
    act(() => result.current.pause());
    expect(stop).toHaveBeenCalledWith();
    act(() => result.current.toggleMute());
    await act(async () => result.current.start(sequence));
    act(() => vi.advanceTimersByTime(3000));
    expect(tone).toHaveBeenCalledTimes(3);
    unmount();
    expect(context.close).toHaveBeenCalledOnce();
  });
});

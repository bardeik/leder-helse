"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { getTimedSequenceState } from "@/domain/timedSequence";
import type { TimedSequence, TimedSequenceState } from "@/domain/types";

type Session = { sequence: TimedSequence | null; state: TimedSequenceState | null; running: boolean };
const idle: Session = { sequence: null, state: null, running: false };

export function useSequenceTimer() {
  const [session, setSession] = useState<Session>(idle);
  const [muted, setMuted] = useState(false);
  const [wakeStatus, setWakeStatus] = useState<"inactive" | "pending" | "active" | "unavailable">("inactive");
  const [audioUnavailable, setAudioUnavailable] = useState(false);
  const current = useRef(session);
  const mutedRef = useRef(false);
  const startedAt = useRef(0);
  const elapsedAtStart = useRef(0);
  const lastCue = useRef("");
  const audio = useRef<AudioContext | null>(null);
  const tones = useRef(new Set<OscillatorNode>());
  const lock = useRef<WakeLockSentinel | null>(null);
  const generation = useRef(0);

  function publish(next: Session) {
    current.current = next;
    setSession(next);
  }

  function stopTones() {
    for (const oscillator of tones.current) {
      try {
        oscillator.stop();
      } catch {}
    }
    tones.current.clear();
  }

  function releaseLock() {
    generation.current += 1;
    const sentinel = lock.current;
    lock.current = null;
    if (sentinel) void sentinel.release().catch(() => undefined);
  }

  async function acquireLock() {
    if (lock.current && !lock.current.released) return;
    const request = ++generation.current;
    setWakeStatus("pending");
    try {
      if (!navigator.wakeLock) throw new Error("Wake lock unavailable");
      const sentinel = await navigator.wakeLock.request("screen");
      if (request !== generation.current) {
        void sentinel.release().catch(() => undefined);
        return;
      }
      lock.current = sentinel;
      setWakeStatus("active");
      sentinel.addEventListener("release", () => {
        if (lock.current !== sentinel) return;
        lock.current = null;
        setWakeStatus("unavailable");
      });
    } catch {
      if (request === generation.current) setWakeStatus("unavailable");
    }
  }

  function cue(state: TimedSequenceState, transition: boolean) {
    const seconds = Math.ceil(state.remainingMs / 1000);
    const countdown = state.phase === "running" && seconds >= 1 && seconds <= 3;
    if (!transition && !countdown) return;
    const key = state.phase === "complete" ? "complete" : `${state.repetitionIndex}:${state.stepIndex}:${seconds}`;
    if (mutedRef.current || key === lastCue.current || audio.current?.state !== "running") return;
    lastCue.current = key;
    try {
      const context = audio.current;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const duration = transition || seconds === 1 ? 0.7 : 0.12;
      oscillator.frequency.value = state.phase === "complete" ? 1100 : transition ? 550 : 880;
      oscillator.connect(gain);
      gain.connect(context.destination);
      gain.gain.setValueAtTime(0.25, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
      tones.current.add(oscillator);
      oscillator.onended = () => {
        tones.current.delete(oscillator);
        oscillator.disconnect();
        gain.disconnect();
      };
      oscillator.start(context.currentTime);
      oscillator.stop(context.currentTime + duration);
    } catch {
      setAudioUnavailable(true);
    }
  }

  function tick() {
    const previous = current.current;
    if (!previous.running || !previous.sequence || !previous.state) return;
    const elapsed = elapsedAtStart.current + Math.max(0, Math.floor(performance.now() - startedAt.current));
    const state = getTimedSequenceState(previous.sequence, Math.min(elapsed, previous.sequence.totalDurationMs));
    const transition =
      state.phase === "complete" ||
      (previous.state.phase === "running" &&
        state.phase === "running" &&
        (state.stepIndex !== previous.state.stepIndex || state.repetitionIndex !== previous.state.repetitionIndex));
    publish({ ...previous, state, running: state.phase !== "complete" });
    cue(state, transition);
    if (state.phase === "complete") {
      releaseLock();
      setWakeStatus("inactive");
    }
  }

  function pause() {
    tick();
    publish({ ...current.current, running: false });
    stopTones();
  }

  function start(sequence: TimedSequence) {
    if (current.current.running || current.current.state?.phase === "complete") return;
    const selected = current.current.sequence ?? sequence;
    const state = current.current.state ?? getTimedSequenceState(selected, 0);
    elapsedAtStart.current = state.elapsedMs;
    startedAt.current = performance.now();
    publish({ sequence: selected, state, running: true });
    try {
      audio.current ??= new AudioContext();
      void audio.current
        .resume()
        .then(() => {
          setAudioUnavailable(false);
          if (current.current.running && current.current.state) cue(current.current.state, false);
        })
        .catch(() => setAudioUnavailable(true));
    } catch {
      setAudioUnavailable(true);
    }
    void acquireLock();
  }

  function reset() {
    stopTones();
    releaseLock();
    setWakeStatus("inactive");
    lastCue.current = "";
    publish(idle);
  }

  function toggleMute() {
    mutedRef.current = !mutedRef.current;
    setMuted(mutedRef.current);
    if (mutedRef.current) stopTones();
  }

  const onTick = useEffectEvent(tick);
  const onVisibilityChange = useEffectEvent(() => {
    if (document.visibilityState === "hidden") {
      pause();
      releaseLock();
      setWakeStatus("inactive");
    } else if (current.current.sequence && current.current.state?.phase !== "complete") {
      void acquireLock();
    }
  });
  useEffect(() => {
    const interval = window.setInterval(onTick, 50);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      stopTones();
      releaseLock();
      if (audio.current) void audio.current.close().catch(() => undefined);
    };
  }, []);

  return { ...session, muted, wakeStatus, audioUnavailable, start, pause, reset, toggleMute };
}

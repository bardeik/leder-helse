"use client";

import { useState } from "react";
import { sequenceTimerSettingsSchema } from "@/domain/schemas";
import { createTimedSequence, getTimedSequenceState } from "@/domain/timedSequence";
import type { TimedSequenceStep } from "@/domain/types";
import { useSequenceTimer } from "@/features/sequence-timer/hooks/useSequenceTimer";
import { useTranslation } from "@/i18n/LanguageProvider";

type Settings = { work: string; rest: string; rounds: string; hold: string; transition: string };

export function SequenceTimerPage() {
  const { translations: t } = useTranslation();
  const [mode, setMode] = useState<"tabata" | "stretching">("tabata");
  const [draft, setDraft] = useState<Settings>({ work: "20", rest: "10", rounds: "8", hold: "30", transition: "5" });
  const timer = useSequenceTimer();
  const activeDraft =
    mode === "tabata" ? { ...draft, hold: "30", transition: "5" } : { ...draft, work: "20", rest: "10", rounds: "8" };
  const parsed = sequenceTimerSettingsSchema.safeParse(
    Object.fromEntries(
      Object.entries(activeDraft).map(([key, value]) => [key, value.trim() === "" ? NaN : Number(value)])
    )
  );
  const fields: { name: keyof Settings; label: string; min: number; max: number }[] =
    mode === "tabata"
      ? [
          { name: "work", label: t.sequenceTimer.work, min: 1, max: 600 },
          { name: "rest", label: t.sequenceTimer.rest, min: 0, max: 600 },
          { name: "rounds", label: t.sequenceTimer.rounds, min: 1, max: 99 }
        ]
      : [
          { name: "hold", label: t.sequenceTimer.hold, min: 1, max: 600 },
          { name: "transition", label: t.sequenceTimer.transition, min: 0, max: 600 }
        ];
  let preview = null;
  if (parsed.success) {
    const { work, rest, rounds, hold, transition } = parsed.data;
    const steps: TimedSequenceStep[] =
      mode === "tabata"
        ? [
            { name: t.sequenceTimer.exercise, kind: "activity", durationMs: work * 1000 },
            ...(rest ? [{ name: t.manualTimer.phase.rest, kind: "rest" as const, durationMs: rest * 1000 }] : [])
          ]
        : [
            t.sequenceTimer.hamstringLeft,
            t.sequenceTimer.hamstringRight,
            t.sequenceTimer.calfLeft,
            t.sequenceTimer.calfRight,
            t.sequenceTimer.shoulders
          ].flatMap((name, index) => [
            ...(index && transition
              ? [{ name: t.sequenceTimer.transitionStep, kind: "rest" as const, durationMs: transition * 1000 }]
              : []),
            { name, kind: "activity" as const, durationMs: hold * 1000 }
          ]);
    preview = createTimedSequence({ steps, repetitions: mode === "tabata" ? rounds : 1, omitFinalRest: true });
  }
  const sequence = timer.sequence ?? preview;
  const state = timer.state ?? (sequence ? getTimedSequenceState(sequence, 0) : null);
  const next =
    sequence && state?.phase === "running"
      ? getTimedSequenceState(sequence, state.elapsedMs + state.remainingMs)
      : null;
  const nextExercise =
    sequence && next?.phase === "running" && next.step.kind === "rest"
      ? getTimedSequenceState(sequence, next.elapsedMs + next.remainingMs)
      : next;
  const complete = state?.phase === "complete";
  const progress = sequence && state ? Math.floor((state.elapsedMs / sequence.totalDurationMs) * 100) : 0;

  return (
    <section
      className={`manual-timer manual-timer-${complete ? "complete" : state?.phase === "running" ? state.step.kind : "activity"}`}
    >
      <h1>{t.nav.pages.sequenceTimer}</h1>
      <fieldset disabled={!!timer.sequence} className="sequence-settings">
        <legend>{t.nav.pages.sequenceTimer}</legend>
        <div className="sequence-modes">
          <label>
            <input type="radio" name="sequence-mode" checked={mode === "tabata"} onChange={() => setMode("tabata")} />{" "}
            {t.sequenceTimer.tabata}
          </label>
          <label>
            <input
              type="radio"
              name="sequence-mode"
              checked={mode === "stretching"}
              onChange={() => setMode("stretching")}
            />{" "}
            {t.sequenceTimer.stretching}
          </label>
        </div>
        {mode === "stretching" && <p>{t.sequenceTimer.preset}</p>}
        <div className="manual-timer-settings">
          {fields.map((field) => (
            <div className="manual-timer-setting" key={field.name}>
              <label htmlFor={`sequence-${field.name}`}>{field.label}</label>
              <input
                id={`sequence-${field.name}`}
                type="number"
                inputMode="numeric"
                min={field.min}
                max={field.max}
                step="1"
                value={draft[field.name]}
                aria-invalid={
                  parsed.success
                    ? undefined
                    : !Number.isInteger(Number(draft[field.name])) ||
                      draft[field.name].trim() === "" ||
                      Number(draft[field.name]) < field.min ||
                      Number(draft[field.name]) > field.max
                }
                aria-describedby={!parsed.success ? "sequence-error" : undefined}
                onChange={(event) => setDraft({ ...draft, [field.name]: event.target.value })}
              />
            </div>
          ))}
        </div>
      </fieldset>
      {!parsed.success && (
        <p id="sequence-error" role="alert">
          {t.sequenceTimer.invalid}
        </p>
      )}
      <div className="manual-timer-display">
        <p className="manual-timer-phase" role="status">
          {complete
            ? t.manualTimer.phase.complete
            : timer.sequence && !timer.running
              ? t.manualTimer.phase.paused
              : t.sequenceTimer.current}
        </p>
        <output className="manual-timer-seconds" aria-label={t.manualTimer.seconds}>
          {state ? Math.ceil(state.remainingMs / 1000) : "–"}
        </output>
        <p>
          <strong>{t.sequenceTimer.current}:</strong>{" "}
          {state?.phase === "running" ? state.step.name : t.sequenceTimer.none}
        </p>
        <p>
          <strong>{t.sequenceTimer.next}:</strong> {next?.phase === "running" ? next.step.name : t.sequenceTimer.none}
        </p>
        <p>
          <strong>{t.sequenceTimer.nextExercise}:</strong>{" "}
          {nextExercise?.phase === "running" ? nextExercise.step.name : t.sequenceTimer.none}
        </p>
        {mode === "tabata" && state?.phase === "running" && sequence && (
          <p>{t.manualTimer.currentRound(state.repetitionIndex + 1, sequence.repetitions)}</p>
        )}
        <label htmlFor="sequence-progress">
          {t.sequenceTimer.progress}: {progress}%
        </label>
        <progress id="sequence-progress" value={progress} max="100" />
      </div>
      <div className="manual-timer-controls">
        {timer.running ? (
          <button type="button" className="primary" onClick={timer.pause}>
            {t.manualTimer.pause}
          </button>
        ) : (
          <button
            type="button"
            className="primary"
            disabled={!preview || complete}
            onClick={() => preview && timer.start(preview)}
          >
            {timer.sequence ? t.manualTimer.resume : t.manualTimer.start}
          </button>
        )}
        <button
          type="button"
          className="secondary"
          disabled={!timer.sequence}
          onClick={() => {
            if (complete || window.confirm(t.sequenceTimer.confirmReset)) timer.reset();
          }}
        >
          {t.manualTimer.reset}
        </button>
        <button type="button" className="secondary" aria-pressed={timer.muted} onClick={timer.toggleMute}>
          {timer.muted ? t.manualTimer.unmute : t.manualTimer.mute}
        </button>
      </div>
      <div className="manual-timer-notices" aria-live="polite">
        {timer.wakeStatus === "active" && <p className="muted">{t.manualTimer.wakeActive}</p>}
        {timer.sequence && !complete && timer.wakeStatus === "unavailable" && (
          <p role="alert">{t.manualTimer.wakeUnavailable}</p>
        )}
        {timer.sequence && !complete && timer.audioUnavailable && <p role="alert">{t.manualTimer.audioUnavailable}</p>}
      </div>
    </section>
  );
}

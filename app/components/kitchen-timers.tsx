"use client";

import { useState, useSyncExternalStore } from "react";

import { formatDuration } from "@/app/lib/measures";
import { timerRemaining, usePantry } from "@/app/lib/store";
import type { Recipe, Timer } from "@/app/lib/types";

type Ticker = {
  subscribe: (listener: () => void) => () => void;
  snapshot: () => number;
};

const tickers = new Map<number, Ticker>();

/** One shared interval per tick length, however many clocks are on screen. */
function ticker(intervalMs: number): Ticker {
  const existing = tickers.get(intervalMs);
  if (existing) return existing;

  const listeners = new Set<() => void>();
  let handle: ReturnType<typeof setInterval> | null = null;

  const created: Ticker = {
    subscribe(listener) {
      listeners.add(listener);
      if (!handle) handle = setInterval(() => listeners.forEach((notify) => notify()), intervalMs);

      return () => {
        listeners.delete(listener);
        if (!listeners.size && handle) {
          clearInterval(handle);
          handle = null;
        }
      };
    },
    // Rounded to the tick so the value is stable between renders.
    snapshot: () => Math.floor(Date.now() / intervalMs) * intervalMs,
  };

  tickers.set(intervalMs, created);
  return created;
}

/**
 * The current time, as an external source React subscribes to. It reads `null`
 * on the server, so the markup never claims a time the browser disagrees with.
 */
export function useNow(intervalMs = 1000): number | null {
  const clock = ticker(intervalMs);
  return useSyncExternalStore<number | null>(clock.subscribe, clock.snapshot, () => null);
}

const TIME_FORMAT = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
const SECONDS_FORMAT = new Intl.DateTimeFormat(undefined, { second: "2-digit" });
const DATE_FORMAT = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" });

/** The clock above the method, for "prove until 4:15" style instructions. */
export function KitchenClock() {
  const now = useNow();
  const date = now === null ? null : new Date(now);

  return (
    <div className="clock" aria-live="off">
      <span className="clock__label">Kitchen clock</span>
      <p className="clock__time">
        {date ? TIME_FORMAT.format(date) : "--:--"}
        <small>{date ? SECONDS_FORMAT.format(date).padStart(2, "0") : "--"}</small>
      </p>
      <span className="clock__date">{date ? DATE_FORMAT.format(date) : ""}</span>
    </div>
  );
}

const PRESETS = [1, 5, 10, 20, 45];

/** Preset and custom timers, tied to the recipe you are cooking. */
export function TimerStarter({ recipe }: { recipe?: Recipe }) {
  const { startTimer } = usePantry();
  const [minutes, setMinutes] = useState("");

  const start = (value: number, label?: string) =>
    startTimer({
      label: label ?? `${value} min`,
      durationMs: value * 60_000,
      recipeId: recipe?.id,
      recipeTitle: recipe?.title,
    });

  return (
    <div className="timer-starter">
      <span className="tool__label">Timers</span>
      <div className="timer-starter__presets">
        {PRESETS.map((preset) => (
          <button key={preset} type="button" className="pill-button" onClick={() => start(preset)}>
            {preset} min
          </button>
        ))}
      </div>
      <form
        className="timer-starter__custom"
        onSubmit={(event) => {
          event.preventDefault();
          const value = Number(minutes);
          if (!Number.isFinite(value) || value <= 0) return;
          start(Math.min(720, Math.round(value)));
          setMinutes("");
        }}
      >
        <label>
          <span className="sr-only">Timer length in minutes</span>
          <input
            value={minutes}
            onChange={(event) => setMinutes(event.target.value)}
            inputMode="numeric"
            placeholder="mins"
            aria-label="Timer length in minutes"
          />
        </label>
        <button type="submit" className="pill-button pill-button--solid">
          Start
        </button>
      </form>
    </div>
  );
}

function TimerRow({ timer, compact }: { timer: Timer; compact?: boolean }) {
  const { pauseTimer, resumeTimer, resetTimer, dismissTimer } = usePantry();
  const now = useNow(500);
  const remaining = now === null ? timer.remainingMs : timerRemaining(timer, now);
  const progress = timer.durationMs ? Math.max(0, Math.min(1, remaining / timer.durationMs)) : 0;
  const running = timer.endsAt !== null;

  return (
    <li className={`timer${timer.done ? " timer--done" : ""}${compact ? " timer--compact" : ""}`}>
      <div className="timer__head">
        <span className="timer__label">{timer.label}</span>
        <strong className="timer__readout">{timer.done ? "time's up" : formatDuration(remaining)}</strong>
      </div>
      {!compact && timer.recipeTitle ? <span className="timer__recipe">{timer.recipeTitle}</span> : null}
      <div className="timer__track" aria-hidden="true">
        <i style={{ width: `${progress * 100}%` }} />
      </div>
      <div className="timer__actions">
        {timer.done ? (
          <>
            <button type="button" className="tiny-button" onClick={() => resetTimer(timer.id)}>
              Again
            </button>
            <button type="button" className="tiny-button" onClick={() => dismissTimer(timer.id)}>
              Clear
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="tiny-button"
              onClick={() => (running ? pauseTimer(timer.id) : resumeTimer(timer.id))}
            >
              {running ? "Pause" : "Resume"}
            </button>
            <button type="button" className="tiny-button" onClick={() => resetTimer(timer.id)}>
              Reset
            </button>
            <button
              type="button"
              className="tiny-button"
              onClick={() => dismissTimer(timer.id)}
              aria-label={`Cancel ${timer.label} timer`}
            >
              ✕
            </button>
          </>
        )}
      </div>
    </li>
  );
}

/**
 * Running timers. They live in the shared pantry state, so a timer started on a
 * recipe page keeps counting while you shop the market list.
 */
export function TimerList({ compact, recipeId }: { compact?: boolean; recipeId?: string }) {
  const { state } = usePantry();
  const timers = recipeId ? state.timers.filter((timer) => timer.recipeId === recipeId) : state.timers;

  if (!timers.length) return null;

  return (
    <ul className={compact ? "timer-list timer-list--compact" : "timer-list"}>
      {timers.map((timer) => (
        <TimerRow key={timer.id} timer={timer} compact={compact} />
      ))}
    </ul>
  );
}

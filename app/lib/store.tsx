"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { normalizeName } from "./measures";
import type { PlannedRecipe } from "./market";
import { findLibraryRecipe } from "./recipes";
import type { GroupMode, PantryState, Recipe, Timer } from "./types";

const STORAGE_KEY = "saffron-pantry-v2";
const LEGACY_STORAGE_KEY = "saffron-pantry-v1";

/** A first-run menu, so a new kitchen is not an empty room. */
const STARTER_PLAN = ["mdb-52834", "mdb-52814", "mdb-52963"];

/** Pantry data plus one flag that is never saved: whether the store has loaded. */
type StoreState = PantryState & { hydrated: boolean };

const INITIAL_STATE: StoreState = {
  version: 2,
  hydrated: false,
  plan: [],
  saved: {},
  picked: [],
  progress: {},
  notes: {},
  timers: [],
  preferences: { groupBy: "aisle", hidePicked: false, units: "source" },
};

type Action =
  | { type: "hydrate"; state: PantryState }
  | { type: "add"; recipe: Recipe }
  | { type: "remove"; recipeId: string }
  | { type: "batches"; recipeId: string; batches: number }
  | { type: "cook-next"; recipeId: string }
  | { type: "toggle-picked"; key: string }
  | { type: "picked"; keys: string[]; picked: boolean }
  | { type: "clear-picked" }
  | { type: "toggle-step"; recipeId: string; step: number }
  | { type: "reset-steps"; recipeId: string }
  | { type: "note"; recipeId: string; note: string }
  | { type: "preference"; preferences: Partial<PantryState["preferences"]> }
  | { type: "timer-start"; timer: Timer }
  | { type: "timer-pause"; id: string; remainingMs: number }
  | { type: "timer-resume"; id: string; endsAt: number }
  | { type: "timer-reset"; id: string }
  | { type: "timer-done"; ids: string[] }
  | { type: "timer-dismiss"; id: string };

function reducer(state: StoreState, action: Action): StoreState {
  switch (action.type) {
    case "hydrate":
      return { ...action.state, hydrated: true };

    case "add": {
      if (state.plan.some((entry) => entry.recipeId === action.recipe.id)) return state;

      // Library recipes live in the bundle; anything else has to be kept.
      const saved =
        action.recipe.origin === "library"
          ? state.saved
          : { ...state.saved, [action.recipe.id]: action.recipe };

      return {
        ...state,
        saved,
        plan: [...state.plan, { recipeId: action.recipe.id, batches: 1, addedAt: Date.now() }],
      };
    }

    case "remove":
      return { ...state, plan: state.plan.filter((entry) => entry.recipeId !== action.recipeId) };

    case "batches":
      return {
        ...state,
        plan: state.plan.map((entry) =>
          entry.recipeId === action.recipeId
            ? { ...entry, batches: Math.min(8, Math.max(1, action.batches)) }
            : entry,
        ),
      };

    case "cook-next": {
      const entry = state.plan.find((item) => item.recipeId === action.recipeId);
      if (!entry) return state;
      return { ...state, plan: [entry, ...state.plan.filter((item) => item !== entry)] };
    }

    case "toggle-picked":
      return {
        ...state,
        picked: state.picked.includes(action.key)
          ? state.picked.filter((key) => key !== action.key)
          : [...state.picked, action.key],
      };

    case "picked":
      return {
        ...state,
        picked: action.picked
          ? Array.from(new Set([...state.picked, ...action.keys]))
          : state.picked.filter((key) => !action.keys.includes(key)),
      };

    case "clear-picked":
      return { ...state, picked: [] };

    case "toggle-step": {
      const done = state.progress[action.recipeId] ?? [];
      const next = done.includes(action.step)
        ? done.filter((step) => step !== action.step)
        : [...done, action.step];
      return { ...state, progress: { ...state.progress, [action.recipeId]: next } };
    }

    case "reset-steps":
      return { ...state, progress: { ...state.progress, [action.recipeId]: [] } };

    case "note":
      return { ...state, notes: { ...state.notes, [action.recipeId]: action.note } };

    case "preference":
      return { ...state, preferences: { ...state.preferences, ...action.preferences } };

    case "timer-start":
      return { ...state, timers: [...state.timers, action.timer] };

    case "timer-pause":
      return {
        ...state,
        timers: state.timers.map((timer) =>
          timer.id === action.id ? { ...timer, endsAt: null, remainingMs: action.remainingMs } : timer,
        ),
      };

    case "timer-resume":
      return {
        ...state,
        timers: state.timers.map((timer) =>
          timer.id === action.id ? { ...timer, endsAt: action.endsAt, done: false } : timer,
        ),
      };

    case "timer-reset":
      return {
        ...state,
        timers: state.timers.map((timer) =>
          timer.id === action.id
            ? { ...timer, endsAt: null, remainingMs: timer.durationMs, done: false }
            : timer,
        ),
      };

    case "timer-done":
      return {
        ...state,
        timers: state.timers.map((timer) =>
          action.ids.includes(timer.id) ? { ...timer, done: true, endsAt: null, remainingMs: 0 } : timer,
        ),
      };

    case "timer-dismiss":
      return { ...state, timers: state.timers.filter((timer) => timer.id !== action.id) };
  }
}

type LegacyRecipe = {
  id?: string;
  title?: string;
  source?: string;
  time?: string;
  servings?: string;
  ingredients?: { name?: string; amount?: string }[];
  instructions?: string[];
};

/** Reads the first version of the pantry so nothing saved back then is lost. */
function migrateLegacy(raw: string): PantryState | null {
  try {
    const data = JSON.parse(raw) as { plannedRecipes?: LegacyRecipe[]; checkedItems?: string[] };
    const recipes = (data.plannedRecipes ?? []).filter((recipe) => recipe.id && recipe.title);
    if (!recipes.length) return null;

    const saved: Record<string, Recipe> = {};
    for (const recipe of recipes) {
      saved[recipe.id as string] = {
        id: recipe.id as string,
        title: recipe.title as string,
        origin: "import",
        ingredients: (recipe.ingredients ?? []).map((item) => ({
          name: item.name ?? "",
          measure: item.amount ?? "",
        })),
        steps: recipe.instructions ?? [],
        tags: [],
        time: recipe.time,
        servings: recipe.servings,
        sourceName: recipe.source,
      };
    }

    return {
      ...INITIAL_STATE,
      saved,
      plan: recipes.map((recipe, index) => ({
        recipeId: recipe.id as string,
        batches: 1,
        addedAt: Date.now() + index,
      })),
      picked: (data.checkedItems ?? []).map(normalizeName),
    };
  } catch {
    return null;
  }
}

function loadState(): PantryState {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<PantryState>;
      return {
        ...INITIAL_STATE,
        ...parsed,
        version: 2,
        preferences: { ...INITIAL_STATE.preferences, ...parsed.preferences },
      };
    }

    const legacy = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacy) {
      const migrated = migrateLegacy(legacy);
      if (migrated) return migrated;
    }
  } catch {
    // A blocked or corrupt store should not stop the kitchen working.
  }

  return {
    ...INITIAL_STATE,
    plan: STARTER_PLAN.filter(findLibraryRecipe).map((recipeId, index) => ({
      recipeId,
      batches: 1,
      addedAt: index,
    })),
  };
}

/** Three short notes, so a finished timer is heard from the other room. */
function chime() {
  try {
    const AudioContextClass = window.AudioContext ?? (window as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;

    const context = new AudioContextClass();
    [0, 0.28, 0.56].forEach((offset, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = index === 2 ? 1046 : 784;
      gain.gain.setValueAtTime(0.0001, context.currentTime + offset);
      gain.gain.exponentialRampToValueAtTime(0.22, context.currentTime + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + offset + 0.22);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(context.currentTime + offset);
      oscillator.stop(context.currentTime + offset + 0.24);
    });

    setTimeout(() => void context.close(), 1200);
  } catch {
    // Sound is a nicety; the on-screen alert is the real notification.
  }
}

type PantryContextValue = {
  hydrated: boolean;
  state: StoreState;
  /** Recipes on the menu, in menu order, with their batch counts. */
  planned: PlannedRecipe[];
  plannedIds: string[];
  notice: string;
  getRecipe: (id: string) => Recipe | undefined;
  isPlanned: (id: string) => boolean;
  addRecipe: (recipe: Recipe) => void;
  removeRecipe: (recipeId: string) => void;
  setBatches: (recipeId: string, batches: number) => void;
  cookNext: (recipeId: string) => void;
  togglePicked: (key: string) => void;
  setPickedMany: (keys: string[], picked: boolean) => void;
  clearPicked: () => void;
  toggleStep: (recipeId: string, step: number) => void;
  resetSteps: (recipeId: string) => void;
  setNote: (recipeId: string, note: string) => void;
  setPreferences: (preferences: Partial<PantryState["preferences"]>) => void;
  setGroupBy: (groupBy: GroupMode) => void;
  startTimer: (options: { label: string; durationMs: number; recipeId?: string; recipeTitle?: string }) => void;
  pauseTimer: (id: string) => void;
  resumeTimer: (id: string) => void;
  resetTimer: (id: string) => void;
  dismissTimer: (id: string) => void;
  notify: (message: string) => void;
};

const PantryContext = createContext<PantryContextValue | null>(null);

export function PantryProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, INITIAL_STATE);
  const [notice, setNotice] = useState("");
  const noticeTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hydrated = state.hydrated;

  useEffect(() => {
    dispatch({ type: "hydrate", state: loadState() });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const { hydrated: loaded, ...pantry } = state;
      void loaded;
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(pantry));
    } catch {
      // Storage can be full or disabled; the session still works.
    }
  }, [hydrated, state]);

  const notify = useCallback((message: string) => {
    setNotice(message);
    if (noticeTimeout.current) clearTimeout(noticeTimeout.current);
    noticeTimeout.current = setTimeout(() => setNotice(""), 3600);
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimeout.current) clearTimeout(noticeTimeout.current);
    };
  }, []);

  // Each running timer waits for its own moment rather than being polled, so a
  // timer is still exact after the tab has been in the background.
  useEffect(() => {
    const handles = state.timers
      .filter((timer) => timer.endsAt !== null && !timer.done)
      .map((timer) =>
        setTimeout(
          () => {
            dispatch({ type: "timer-done", ids: [timer.id] });
            notify(`${timer.label} is up.`);
            chime();
          },
          Math.max(0, (timer.endsAt as number) - Date.now()),
        ),
      );

    return () => handles.forEach(clearTimeout);
  }, [notify, state.timers]);

  const getRecipe = useCallback(
    (id: string) => findLibraryRecipe(id) ?? state.saved[id],
    [state.saved],
  );

  const planned = useMemo(
    () =>
      state.plan
        .map((entry) => {
          const recipe = getRecipe(entry.recipeId);
          return recipe ? { recipe, batches: entry.batches } : null;
        })
        .filter((entry): entry is PlannedRecipe => entry !== null),
    [getRecipe, state.plan],
  );

  const plannedIds = useMemo(() => state.plan.map((entry) => entry.recipeId), [state.plan]);

  const value = useMemo<PantryContextValue>(
    () => ({
      hydrated,
      state,
      planned,
      plannedIds,
      notice,
      getRecipe,
      isPlanned: (id) => plannedIds.includes(id),
      addRecipe: (recipe) => {
        dispatch({ type: "add", recipe });
        notify(
          plannedIds.includes(recipe.id)
            ? `${recipe.title} is already on your menu.`
            : `${recipe.title} is on the menu — its groceries are on the list.`,
        );
      },
      removeRecipe: (recipeId) => {
        dispatch({ type: "remove", recipeId });
        notify("Taken off the menu.");
      },
      setBatches: (recipeId, batches) => dispatch({ type: "batches", recipeId, batches }),
      cookNext: (recipeId) => {
        dispatch({ type: "cook-next", recipeId });
        notify("Moved to the front of the menu.");
      },
      togglePicked: (key) => dispatch({ type: "toggle-picked", key }),
      setPickedMany: (keys, picked) => dispatch({ type: "picked", keys, picked }),
      clearPicked: () => {
        dispatch({ type: "clear-picked" });
        notify("Market list reset.");
      },
      toggleStep: (recipeId, step) => dispatch({ type: "toggle-step", recipeId, step }),
      resetSteps: (recipeId) => dispatch({ type: "reset-steps", recipeId }),
      setNote: (recipeId, note) => dispatch({ type: "note", recipeId, note }),
      setPreferences: (preferences) => dispatch({ type: "preference", preferences }),
      setGroupBy: (groupBy) => dispatch({ type: "preference", preferences: { groupBy } }),
      startTimer: ({ label, durationMs, recipeId, recipeTitle }) => {
        dispatch({
          type: "timer-start",
          timer: {
            id: `timer-${Date.now()}-${Math.round(Math.random() * 1000)}`,
            label,
            recipeId,
            recipeTitle,
            durationMs,
            endsAt: Date.now() + durationMs,
            remainingMs: durationMs,
            done: false,
          },
        });
        notify(`${label} timer started.`);
      },
      pauseTimer: (id) => {
        const timer = state.timers.find((item) => item.id === id);
        if (!timer?.endsAt) return;
        dispatch({ type: "timer-pause", id, remainingMs: Math.max(0, timer.endsAt - Date.now()) });
      },
      resumeTimer: (id) => {
        const timer = state.timers.find((item) => item.id === id);
        if (!timer) return;
        dispatch({ type: "timer-resume", id, endsAt: Date.now() + timer.remainingMs });
      },
      resetTimer: (id) => dispatch({ type: "timer-reset", id }),
      dismissTimer: (id) => dispatch({ type: "timer-dismiss", id }),
      notify,
    }),
    [getRecipe, hydrated, notice, notify, planned, plannedIds, state],
  );

  return <PantryContext.Provider value={value}>{children}</PantryContext.Provider>;
}

export function usePantry(): PantryContextValue {
  const context = useContext(PantryContext);
  if (!context) throw new Error("usePantry must be used inside <PantryProvider>");
  return context;
}

/** Milliseconds left on a timer, whether it is running or paused. */
export function timerRemaining(timer: Timer, now: number): number {
  return timer.endsAt === null ? timer.remainingMs : Math.max(0, timer.endsAt - now);
}

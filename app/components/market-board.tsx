"use client";

import Link from "next/link";
import { useMemo } from "react";

import { buildMarketList, countPicked, groupMarketList, marketListText } from "@/app/lib/market";
import { usePantry } from "@/app/lib/store";
import type { GroupMode } from "@/app/lib/types";
import { Opening } from "./opening";

const GROUP_MODES: { mode: GroupMode; label: string; hint: string }[] = [
  { mode: "aisle", label: "By aisle", hint: "grouped the way the shop is laid out" },
  { mode: "recipe", label: "By recipe", hint: "grouped by what you are cooking" },
  { mode: "az", label: "A to Z", hint: "one straight list" },
];

const DIAL_CIRCUMFERENCE = 2 * Math.PI * 19;

function ProgressRing({ percent }: { percent: number }) {
  return (
    <div className="dial" role="img" aria-label={`${percent}% picked up`}>
      <svg viewBox="0 0 44 44">
        <circle className="dial__track" cx="22" cy="22" r="19" />
        <circle
          className="dial__value"
          cx="22"
          cy="22"
          r="19"
          strokeDasharray={DIAL_CIRCUMFERENCE}
          strokeDashoffset={DIAL_CIRCUMFERENCE * (1 - percent / 100)}
        />
      </svg>
      <span>{percent}%</span>
    </div>
  );
}

/** Everything the menu needs, merged and grouped however you shop. */
export function MarketBoard() {
  const { planned, state, hydrated, togglePicked, setPickedMany, clearPicked, setGroupBy, setPreferences, notify } =
    usePantry();

  const metric = state.preferences.units === "metric";
  const { groupBy, hidePicked } = state.preferences;

  const all = useMemo(() => buildMarketList(planned, metric), [metric, planned]);
  const groups = useMemo(() => groupMarketList(planned, groupBy, metric), [groupBy, metric, planned]);

  const picked = countPicked(all, state.picked);
  const progress = all.length ? Math.round((picked / all.length) * 100) : 0;
  const pickedKeys = new Set(state.picked);

  // One long A–Z list flows across columns itself; the grouped views tile.
  const layout =
    groupBy === "recipe" ? "market market--by-recipe" : groupBy === "az" ? "market market--flat" : "market";

  const visibleGroups = groups
    .map((group) => ({
      ...group,
      lines: hidePicked ? group.lines.filter((line) => !pickedKeys.has(line.key)) : group.lines,
    }))
    .filter((group) => group.lines.length);

  async function copyList() {
    try {
      await navigator.clipboard.writeText(marketListText(groups));
      notify("List copied.");
    } catch {
      notify("The browser would not let us copy that.");
    }
  }

  if (!hydrated) return <Opening label="Gathering the list…" />;

  if (!planned.length) {
    return (
      <div className="board">
        <header className="board__head">
          <div>
            <p className="eyebrow">The pantry run</p>
            <h1>
              Market <em>list</em>
            </h1>
          </div>
        </header>
        <section className="empty">
          <div className="empty__art" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
          <h2>Nothing to buy yet</h2>
          <p>Put a recipe on the menu and its ingredients land here, added together and sorted for the shop.</p>
          <div className="empty__actions">
            <Link className="button button--solid" href="/discover">
              Find something to cook
            </Link>
            <Link className="text-link" href="/">
              Back to this week
            </Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="board">
      <header className="board__head">
        <div>
          <p className="eyebrow">The pantry run</p>
          <h1>
            Market <em>list</em>
          </h1>
          <p className="board__lede">
            {all.length} things for {planned.length} {planned.length === 1 ? "recipe" : "recipes"}. The same ingredient
            twice? Added together.
          </p>
        </div>
        <div className="board__head-actions">
          <ProgressRing percent={progress} />
          <button type="button" className="button" onClick={copyList}>
            Copy list
          </button>
          <button type="button" className="button" onClick={clearPicked} disabled={!picked}>
            Reset ticks
          </button>
        </div>
      </header>

      <section className="progress" aria-label="Shopping progress">
        <div className="progress__bar">
          <i style={{ width: `${progress}%` }} />
        </div>
        <p>
          <strong>
            {picked} of {all.length}
          </strong>{" "}
          in the basket
          {picked === all.length ? " — that's the lot." : ""}
        </p>
      </section>

      <section className="market-controls" aria-label="List options">
        <div className="segmented" role="group" aria-label="Group the list by">
          {GROUP_MODES.map((option) => (
            <button
              key={option.mode}
              type="button"
              className={groupBy === option.mode ? "segmented__button segmented__button--on" : "segmented__button"}
              onClick={() => setGroupBy(option.mode)}
              title={option.hint}
              aria-pressed={groupBy === option.mode}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="market-controls__toggles">
          <label className="switch">
            <input
              type="checkbox"
              checked={hidePicked}
              onChange={(event) => setPreferences({ hidePicked: event.target.checked })}
            />
            <span>Hide what I have</span>
          </label>
          <label className="switch">
            <input
              type="checkbox"
              checked={metric}
              onChange={(event) => setPreferences({ units: event.target.checked ? "metric" : "source" })}
            />
            <span>Metric amounts</span>
          </label>
        </div>
      </section>

      {visibleGroups.length ? (
        <div className={layout}>
          {visibleGroups.map((group) => {
            const groupKeys = group.lines.map((line) => line.key);
            const groupPicked = groupKeys.every((key) => pickedKeys.has(key));

            return (
              <section className="market-group" key={group.id}>
                <header className="market-group__head">
                  <h2>
                    {group.hue ? <i style={{ background: `hsl(${group.hue})` }} aria-hidden="true" /> : null}
                    {groupBy === "recipe" ? <Link href={`/recipe/${group.id}`}>{group.title}</Link> : group.title}
                  </h2>
                  <span>
                    {group.subtitle ? <small>{group.subtitle}</small> : null}
                    <button
                      type="button"
                      className="text-link text-link--quiet"
                      onClick={() => setPickedMany(groupKeys, !groupPicked)}
                    >
                      {groupPicked ? "untick all" : "tick all"}
                    </button>
                  </span>
                </header>

                <ul className="market-lines">
                  {group.lines.map((line) => {
                    const isPicked = pickedKeys.has(line.key);
                    return (
                      <li key={line.key} className={isPicked ? "market-line market-line--picked" : "market-line"}>
                        <label>
                          <input type="checkbox" checked={isPicked} onChange={() => togglePicked(line.key)} />
                          <span className="market-line__box" aria-hidden="true">
                            ✓
                          </span>
                          <span className="market-line__name">
                            {line.label}
                            {line.hint ? <small> · {line.hint}</small> : null}
                            {groupBy !== "recipe" && line.from.length > 1 ? (
                              <em>for {line.from.map((source) => source.title).join(", ")}</em>
                            ) : null}
                          </span>
                          <b className="market-line__amount">{line.amount}</b>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      ) : (
        <section className="empty empty--inline">
          <h2>All ticked off</h2>
          <p>
            Nothing left on the list.{" "}
            <button type="button" className="text-link" onClick={() => setPreferences({ hidePicked: false })}>
              Show the whole thing
            </button>{" "}
            or{" "}
            <Link className="text-link" href="/">
              go and cook
            </Link>
            .
          </p>
        </section>
      )}

      <section className="market-from" aria-label="Recipes on this list">
        <p className="eyebrow">All of this comes from</p>
        <div className="market-from__chips">
          {planned.map(({ recipe, batches }) => (
            <Link key={recipe.id} className="chip chip--link" href={`/recipe/${recipe.id}`}>
              {recipe.title}
              {batches > 1 ? <small> ×{batches}</small> : null}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

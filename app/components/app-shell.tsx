"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, type ReactNode } from "react";

import { buildMarketList, countPicked } from "@/app/lib/market";
import { usePantry } from "@/app/lib/store";
import { IconBasket, IconPot, IconSearch } from "./icons";
import { TimerList, useNow } from "./kitchen-timers";

const DATE_FORMAT = new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" });

const NAV = [
  { href: "/", label: "This week", Icon: IconPot },
  { href: "/discover", label: "Discover", Icon: IconSearch },
  { href: "/market", label: "Market list", Icon: IconBasket },
];

function PantryMark() {
  return (
    <span className="mark" aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}

/**
 * The frame around every page: the pantry's shelves down the left, the day and
 * the search shortcut across the top, and any running timers where you can see
 * them from wherever you are.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const now = useNow(30_000);
  const { planned, state, notice, hydrated } = usePantry();

  const marketLines = useMemo(() => buildMarketList(planned), [planned]);
  const picked = countPicked(marketLines, state.picked);
  const leftToBuy = marketLines.length - picked;
  const shopped = marketLines.length ? Math.round((picked / marketLines.length) * 100) : 0;

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        router.push("/discover?focus=1");
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router]);

  const counts: Record<string, number | null> = {
    "/": hydrated ? planned.length : null,
    "/discover": null,
    "/market": hydrated ? leftToBuy : null,
  };

  return (
    <div className="shell">
      <aside className="sidebar">
        <Link className="brand" href="/">
          <PantryMark />
          <span>
            saffron<b>.</b>
          </span>
        </Link>

        <nav className="nav" aria-label="Sections">
          {NAV.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={active ? "nav__link nav__link--active" : "nav__link"}
                aria-current={active ? "page" : undefined}
              >
                <span className="nav__icon">
                  <item.Icon />
                </span>
                <span className="nav__label">{item.label}</span>
                {counts[item.href] !== null ? <b>{counts[item.href]}</b> : null}
              </Link>
            );
          })}
        </nav>

        {planned.length ? (
          <section className="shelf" aria-label="On the menu">
            <span className="eyebrow">On the menu</span>
            <ol className="shelf__list">
              {planned.slice(0, 5).map(({ recipe }, index) => (
                <li key={recipe.id}>
                  <Link href={`/recipe/${recipe.id}`}>
                    <b>{index + 1}</b>
                    <span>{recipe.title}</span>
                  </Link>
                </li>
              ))}
            </ol>
            {planned.length > 5 ? (
              <Link className="shelf__more" href="/">
                +{planned.length - 5} more
              </Link>
            ) : null}
          </section>
        ) : null}

        <div className="sidebar__bottom">
          {state.timers.length ? (
            <section className="sidebar__card" aria-label="Running timers">
              <span className="eyebrow">On the hob</span>
              <TimerList compact />
            </section>
          ) : null}

          {marketLines.length ? (
            <Link className="basket" href="/market">
              <span className="basket__head">
                Market list
                <b>
                  {picked}/{marketLines.length}
                </b>
              </span>
              <span className="progress__bar">
                <i style={{ width: `${shopped}%` }} />
              </span>
              <small>{leftToBuy ? `${leftToBuy} still to buy` : "Nothing left to buy"}</small>
            </Link>
          ) : null}

          <p className="sidebar__note">Everything is saved on this device.</p>
        </div>
      </aside>

      <div className="shell__main">
        <header className="topbar">
          <p className="topbar__date">
            <span aria-hidden="true">✦</span>
            <time className="topbar__date-label" dateTime={now === null ? undefined : new Date(now).toISOString()}>
              {now === null ? "" : DATE_FORMAT.format(new Date(now))}
            </time>
          </p>
          <Link className="topbar__search" href="/discover?focus=1">
            <IconSearch />
            <span className="topbar__search-label">Search recipes</span>
            <kbd aria-hidden="true">⌘K</kbd>
          </Link>
        </header>

        <main className="page">{children}</main>

        <footer className="credit">
          <span>Saffron — my recipe pantry.</span>
          <nav className="credit__links" aria-label="Footer">
            {NAV.map((item) => (
              <Link key={item.href} href={item.href}>
                {item.label}
              </Link>
            ))}
          </nav>
          <span>
            Recipes and photos from{" "}
            <a href="https://www.themealdb.com" target="_blank" rel="noreferrer">
              TheMealDB
            </a>
            .
          </span>
        </footer>
      </div>

      <p className={notice ? "toast toast--visible" : "toast"} role="status" aria-live="polite">
        {notice}
      </p>
    </div>
  );
}

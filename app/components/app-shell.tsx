"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, type ReactNode } from "react";

import { buildMarketList } from "@/app/lib/market";
import { usePantry } from "@/app/lib/store";
import { FoodPhoto } from "./food-photo";
import { IconBasket, IconMenu, IconSearch } from "./icons";
import { TimerList, useNow } from "./kitchen-timers";

const DATE_FORMAT = new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" });

const NAV = [
  { href: "/", label: "This week", Icon: IconMenu },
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
  const leftToBuy = marketLines.filter((line) => !state.picked.includes(line.key)).length;
  const next = planned[0];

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
                {item.label}
                {counts[item.href] !== null ? <b>{counts[item.href]}</b> : null}
              </Link>
            );
          })}
        </nav>

        <div className="sidebar__bottom">
          {state.timers.length ? (
            <section className="sidebar__card sidebar__card--timers" aria-label="Running timers">
              <span className="eyebrow">ON THE HOB</span>
              <TimerList compact />
            </section>
          ) : null}

          {next ? (
            <Link className="up-next" href={`/recipe/${next.recipe.id}`}>
              <FoodPhoto
                src={next.recipe.image}
                blurDataURL={next.recipe.blurDataURL}
                alt=""
                sizes="72px"
                className="photo--tile"
              />
              <span>
                <small>COOKING NEXT</small>
                <strong>{next.recipe.title}</strong>
              </span>
            </Link>
          ) : null}

          <p className="sidebar__note">
            Everything you save stays on this device. {leftToBuy ? `${leftToBuy} things left to buy.` : "Nothing left to buy."}
          </p>
        </div>
      </aside>

      <div className="shell__main">
        <header className="topbar">
          <p className="topbar__date">
            <span aria-hidden="true">✦</span> {now === null ? "" : DATE_FORMAT.format(new Date(now))}
          </p>
          <Link className="topbar__search" href="/discover?focus=1">
            <IconSearch /> Search recipes
            <kbd>⌘K</kbd>
          </Link>
        </header>

        <main className="page">{children}</main>

        <footer className="credit">
          <span>Saffron — your recipe pantry.</span>
          <span>
            Recipe text and photography from{" "}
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

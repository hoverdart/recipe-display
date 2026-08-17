import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [layout, shell, menu, css] = await Promise.all([
  readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
  readFile(new URL("../app/components/app-shell.tsx", import.meta.url), "utf8"),
  readFile(new URL("../app/components/menu-board.tsx", import.meta.url), "utf8"),
  readFile(new URL("../app/saffron.css", import.meta.url), "utf8"),
]);

// These are the seams that broke when new markup was paired with an older CSS
// asset. Keep the asset name and the compatibility hooks intentional.
assert.match(layout, /import "\.\/saffron\.css";/, "the versioned Saffron stylesheet must remain the layout entry");
assert.match(menu, /className="hero featured"/, "the featured recipe needs its current and rolling-deploy classes");
assert.match(menu, /className="hero__glance glance"/, "the ingredient preview needs its compatibility class");

// Global sizing and mobile labels prevent the clipping shown in the UI audit.
assert.match(css, /\*,\s*\n\*::before,\s*\n\*::after\s*{\s*\n\s*box-sizing: border-box;/);
assert.match(shell, /className="topbar__search-label"/);
assert.match(shell, /className="nav__label"/);
assert.match(css, /@media \(max-width: 390px\)/);
assert.match(css, /--saffron: #bd4824;/, "the accessible paprika brand token must remain centralized");

function token(name) {
  const value = css.match(new RegExp(`${name}:\\s*(#[0-9a-f]{6})`, "i"))?.[1];
  assert.ok(value, `missing color token ${name}`);
  return value;
}

function luminance(hex) {
  const channels = hex
    .slice(1)
    .match(/.{2}/g)
    .map((channel) => Number.parseInt(channel, 16) / 255)
    .map((channel) => (channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4));
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrast(foreground, background) {
  const lighter = Math.max(luminance(foreground), luminance(background));
  const darker = Math.min(luminance(foreground), luminance(background));
  return (lighter + 0.05) / (darker + 0.05);
}

assert.ok(contrast(token("--ink-soft"), token("--paper")) >= 4.5, "secondary copy must meet WCAG AA");
assert.ok(contrast(token("--ink-faint"), token("--paper")) >= 4.5, "small muted copy must meet WCAG AA");
assert.ok(contrast(token("--cream"), token("--saffron")) >= 4.5, "brand buttons must meet WCAG AA");

console.log("UI contract checks passed.");

/**
 * Small line icons drawn inline, so they sit on the baseline properly and take
 * the colour of their surroundings — unlike the glyphs they replace.
 */

type IconProps = { className?: string };

const COMMON = {
  width: 16,
  height: 16,
  viewBox: "0 0 16 16",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.4,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  focusable: false,
};

export function IconPot({ className }: IconProps) {
  return (
    <svg {...COMMON} className={className}>
      <path d="M2.6 6.5h10.8v4.2a2.6 2.6 0 0 1-2.6 2.6H5.2a2.6 2.6 0 0 1-2.6-2.6z" />
      <path d="M1.2 6.5h13.6M6 4.2c0-.9.9-1.1.9-2M9.4 4.4c0-.8.7-1 .7-1.8" />
    </svg>
  );
}

export function IconSearch({ className }: IconProps) {
  return (
    <svg {...COMMON} className={className}>
      <circle cx="7" cy="7" r="4.4" />
      <path d="m10.4 10.4 3.1 3.1" />
    </svg>
  );
}

export function IconBasket({ className }: IconProps) {
  return (
    <svg {...COMMON} className={className}>
      <path d="M2 5.5h12l-1.2 7a1.4 1.4 0 0 1-1.4 1.2H4.6a1.4 1.4 0 0 1-1.4-1.2z" />
      <path d="M5.6 5.5 8 2l2.4 3.5M6.4 8.5v2.6M9.6 8.5v2.6" />
    </svg>
  );
}

"use client";

import Image from "next/image";
import { useState } from "react";

/** Photos we can hand to the image optimiser: our own files and the library's source. */
const OPTIMISABLE = ["/", "https://www.themealdb.com/"];

type Props = {
  src?: string;
  blurDataURL?: string;
  alt: string;
  /** Required by next/image for fill photos — how wide it renders. */
  sizes: string;
  className?: string;
  /** Set on the one photo that is the top of the page. */
  eager?: boolean;
};

/**
 * Every dish photo in the app. Falls back to a painted pantry tile when a
 * recipe has no photograph or its photo cannot be loaded, so a card never
 * collapses into an empty box.
 */
export function FoodPhoto({ src, blurDataURL, alt, sizes, className, eager }: Props) {
  const [failed, setFailed] = useState(false);
  const classes = ["photo", className].filter(Boolean).join(" ");

  if (!src || failed) {
    return (
      <div className={`${classes} photo--empty`}>
        <span aria-hidden="true">✦</span>
      </div>
    );
  }

  return (
    <div className={classes}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        className="photo__image"
        placeholder={blurDataURL ? "blur" : "empty"}
        blurDataURL={blurDataURL}
        unoptimized={!OPTIMISABLE.some((prefix) => src.startsWith(prefix))}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : undefined}
        onError={() => setFailed(true)}
      />
    </div>
  );
}

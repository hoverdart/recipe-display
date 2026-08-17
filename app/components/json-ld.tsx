import type { JsonLdData } from "@/app/lib/structured-data";

/**
 * Drops a schema.org block into the page. Server-rendered, so crawlers see it
 * in the HTML without running any JavaScript.
 */
export function JsonLd({ data }: { data: JsonLdData | JsonLdData[] }) {
  // Escaping "<" keeps the JSON from ending the script element early.
  const json = JSON.stringify(data).replace(/</g, "\\u003c");

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

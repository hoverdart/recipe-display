/**
 * What you see for the blink before the browser has read the pantry back out
 * of local storage. Three jars, bobbing.
 */
export function Opening({ label }: { label: string }) {
  return (
    <section className="opening" role="status">
      <div className="empty__art" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <p>{label}</p>
    </section>
  );
}

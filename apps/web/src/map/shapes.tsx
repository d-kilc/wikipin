/** The player's pin. Its point is the middle of the bottom edge. */
export function PinShape() {
  return (
    <svg className="pin" width="30" height="40" viewBox="0 0 30 40" aria-hidden="true">
      <path d="M15 39C15 39 28 23.6 28 14.5a13 13 0 1 0-26 0C2 23.6 15 39 15 39Z" />
      <circle cx="15" cy="14.5" r="4.6" />
    </svg>
  );
}

/** Marks where a place really is. */
export function TargetShape() {
  return (
    <svg className="target" width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
      <circle cx="13" cy="13" r="10.5" />
      <circle className="target-middle" cx="13" cy="13" r="4.4" />
    </svg>
  );
}

/** Points to the right, because that is where CSS motion paths start from. CSS also sets its size. */
export function PlaneShape() {
  return (
    <svg className="plane" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M22.4 12c0 .9-1.3 1.5-3 1.5h-4.3l-5 8h-2l2.5-8h-5l-1.8 2.4H2.2L3.4 12 2.2 8.1h1.6l1.8 2.4h5l-2.5-8h2l5 8h4.3c1.7 0 3 .6 3 1.5Z" />
    </svg>
  );
}

export function CrosshairShape() {
  return (
    <svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true">
      <path d="M24 2v16M24 30v16M2 24h16M30 24h16" />
      <circle cx="24" cy="24" r="1.5" />
    </svg>
  );
}

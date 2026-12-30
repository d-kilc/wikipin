const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** The date on the player's own calendar, such as "2026-12-29". Every day has one game. */
export function dayOf(moment: Date): string {
  const [month, day] = [moment.getMonth() + 1, moment.getDate()].map((n) =>
    String(n).padStart(2, '0'),
  );
  return `${moment.getFullYear()}-${month}-${day}`;
}

/** The midnight that ends the day. When the clocks change, a day has 23 or 25 hours. */
export function endOfDay(moment: Date): Date {
  return new Date(moment.getFullYear(), moment.getMonth(), moment.getDate() + 1);
}

/** A number for each date, one higher every day. Dates have no hours, so no clock can shift them. */
export function dayNumber(day: string): number {
  return Date.parse(day) / MS_PER_DAY;
}

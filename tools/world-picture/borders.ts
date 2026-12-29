/**
 * Sorts out which of Natural Earth's borders the map shows, and how.
 *
 * Natural Earth draws borders where they run on the ground, and says which ones are disputed. Leases
 * and buffer zones aren't borders between countries. Borders in the water are left out too, because
 * there the water itself keeps two countries apart.
 *
 * The disputed borders in the water stay. Without the one between Crimea and Russia, the map would
 * only show the one between Crimea and Ukraine, and take a side.
 */
export function kindOf(border: Record<string, unknown>): 'agreed' | 'disputed' | 'left out' {
  const kind = String(border.FEATURECLA);
  if (kind.startsWith('Disputed')) return 'disputed';
  if (border.TYPE === 'Water Indicator' || /^(Lease|Overlay) limit$/.test(kind)) return 'left out';
  return kind.startsWith('International') ? 'agreed' : 'disputed';
}

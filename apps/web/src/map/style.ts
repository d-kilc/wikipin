import type {
  ExpressionSpecification,
  StyleSpecification,
  SymbolLayerSpecification,
} from 'maplibre-gl';

/** The page's own colours, so the sea runs into the panel. */
const SEA = '#071b33';
const LAND = '#2b5178';

const field = (name: string): ExpressionSpecification => ['get', name];

/** A width in pixels that grows as you zoom in. */
const width = (...stops: [zoom: number, pixels: number][]) =>
  ['interpolate', ['exponential', 1.5], ['zoom'], ...stops.flat()] as ExpressionSpecification;

const isNational: ExpressionSpecification = ['==', field('admin_level'), 2];
const isRegional: ExpressionSpecification = ['==', field('admin_level'), 4];
const isOnLand: ExpressionSpecification = ['!=', field('maritime'), 1];
const isDisputed: ExpressionSpecification = ['==', field('disputed'), 1];

const NAME: ExpressionSpecification = [
  'coalesce',
  field('name:en'),
  field('name:latin'),
  field('name'),
];

interface Label extends Pick<SymbolLayerSpecification, 'minzoom' | 'maxzoom' | 'filter'> {
  size: number | ExpressionSpecification;
  color: string;
}

/** The names of one kind of place, in the page's own typeface. Hidden until the player wants them. */
const label = (id: string, { size, color, ...choice }: Label): SymbolLayerSpecification => ({
  id,
  type: 'symbol',
  source: 'world',
  'source-layer': 'place',
  ...choice,
  layout: {
    visibility: 'none',
    'text-field': NAME,
    'text-font': ['B612'],
    'text-size': size,
    'text-max-width': 7,
    'symbol-sort-key': ['coalesce', field('rank'), 0],
  },
  paint: { 'text-color': color, 'text-halo-color': SEA, 'text-halo-width': 1.4 },
});

/** A name under a dot. The dot is part of the text, so it is never there without its name. */
const dotted = (id: string, options: Label): SymbolLayerSpecification => {
  const layer = label(id, options);
  const layout = {
    'text-field': ['concat', '•\n', NAME],
    'text-anchor': 'top',
    'text-offset': [0, -0.7],
    'text-line-height': 0.9,
  } satisfies SymbolLayerSpecification['layout'];
  return { ...layer, layout: { ...layer.layout, ...layout } };
};

/** The same with wide letters, for what covers an area without being a country. */
const spaced = (id: string, options: Label): SymbolLayerSpecification => {
  const layer = label(id, options);
  return { ...layer, layout: { ...layer.layout, 'text-letter-spacing': 0.1 } };
};

const isA = (...kinds: string[]): ExpressionSpecification => [
  'match',
  field('class'),
  kinds,
  true,
  false,
];
const isCapital: ExpressionSpecification = ['==', field('capital'), 2];
const isBigNation: ExpressionSpecification = ['<=', field('rank'), 2];

const nation = { size: width([0, 10], [3, 13], [6, 18]), color: '#ffffff', maxzoom: 8 };
const city = { size: width([3, 11.5], [8, 14]), color: '#dbe9f6', minzoom: 3 };

/** Where two names don't fit, the one further down stays: Rome, for example, and not Vatican City. */
const labels: SymbolLayerSpecification[] = [
  dotted('town-names', { filter: isA('town'), size: 12, color: '#c5daee', minzoom: 7 }),
  spaced('state-names', {
    filter: isA('state', 'province'),
    size: 11.5,
    color: '#9fc3e6',
    minzoom: 5,
    maxzoom: 8,
  }),
  dotted('city-names', { filter: ['all', isA('city'), ['!', isCapital]], ...city }),
  label('small-nation-names', { filter: ['all', isA('country'), ['!', isBigNation]], ...nation }),
  dotted('capital-names', { filter: ['all', isA('city'), isCapital], ...city }),
  label('nation-names', { filter: ['all', isA('country'), isBigNation], ...nation }),
  {
    ...spaced('sea-names', {
      filter: isA('ocean', 'sea'),
      size: width([0, 11], [5, 14]),
      color: '#9fc3e6',
    }),
    'source-layer': 'water_name',
  },
];

export const LABELS = labels.map(({ id }) => id);

const nationalBorder = { 'line-color': '#8db2d6', 'line-width': width([0, 0.6], [3, 1.1], [8, 2]) };

/**
 * A flat, dark map. Its names are hidden until the player asks for them, because they help a lot.
 *
 * OpenFreeMap serves the shapes, as vectors that stay sharp at every zoom.
 */
export const mapStyle: StyleSpecification = {
  version: 8,
  sources: { world: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } },
  layers: [
    { id: 'land', type: 'background', paint: { 'background-color': LAND } },
    {
      id: 'water',
      type: 'fill',
      source: 'world',
      'source-layer': 'water',
      paint: { 'fill-color': SEA },
    },
    {
      id: 'rivers',
      type: 'line',
      source: 'world',
      'source-layer': 'waterway',
      filter: ['==', field('class'), 'river'],
      paint: { 'line-color': SEA, 'line-width': width([3, 0.8], [8, 1.8], [10, 2.4]) },
    },
    {
      id: 'roads',
      type: 'line',
      source: 'world',
      'source-layer': 'transportation',
      minzoom: 7,
      filter: ['match', field('class'), ['motorway', 'trunk', 'primary'], true, false],
      paint: { 'line-color': '#41688f', 'line-width': width([7, 0.6], [10, 1.8]) },
    },
    {
      id: 'regions',
      type: 'line',
      source: 'world',
      'source-layer': 'boundary',
      minzoom: 3,
      filter: ['all', isRegional, isOnLand],
      paint: { 'line-color': '#4a7199', 'line-width': width([3, 0.8], [8, 1.6]) },
    },
    {
      id: 'countries',
      type: 'line',
      source: 'world',
      'source-layer': 'boundary',
      filter: ['all', isNational, isOnLand, ['!', isDisputed]],
      paint: nationalBorder,
    },
    {
      id: 'disputed',
      type: 'line',
      source: 'world',
      'source-layer': 'boundary',
      filter: ['all', isNational, isDisputed],
      paint: { ...nationalBorder, 'line-dasharray': [3, 2] },
    },
    ...labels,
  ],
};

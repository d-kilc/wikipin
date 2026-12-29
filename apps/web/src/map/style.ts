import type { ExpressionSpecification, StyleSpecification } from 'maplibre-gl';

const field = (name: string): ExpressionSpecification => ['get', name];

/** A line that gets a little wider as you zoom in. */
const width = (far: number, near: number): ExpressionSpecification => [
  'interpolate',
  ['linear'],
  ['zoom'],
  0,
  far,
  6,
  near,
];

const national: ExpressionSpecification = ['==', field('admin_level'), 2];
const onLand: ExpressionSpecification = ['!=', field('maritime'), 1];
const isDisputed: ExpressionSpecification = ['==', field('disputed'), 1];

const BORDER = '#f3efd9';
const WATER = '#103a63';

/**
 * The map on the back of an airline seat, without a single name.
 *
 * It is a picture of the world with sharp lines on top. The picture is our own: tools/world-picture
 * makes it. The lines come from OpenFreeMap, whose tiles hold far more than we draw.
 */
export const mapStyle = (origin: string): StyleSpecification => ({
  version: 8,
  sources: {
    picture: {
      type: 'raster',
      tiles: [`${origin}/world/{z}/{x}/{y}.webp`],
      tileSize: 512,
      maxzoom: 3,
      attribution:
        '<a href="https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/" target="_blank">NASA Earth Observatory</a>',
    },
    lines: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' },
  },
  layers: [
    { id: 'background', type: 'background', paint: { 'background-color': '#0a2443' } },
    { id: 'picture', type: 'raster', source: 'picture' },
    {
      // Seen from afar, the picture shows how deep the sea is. Close up its shores are blurred, so
      // sharp ones take over.
      id: 'water',
      type: 'fill',
      source: 'lines',
      'source-layer': 'water',
      filter: ['!=', field('brunnel'), 'tunnel'],
      paint: {
        'fill-color': WATER,
        'fill-opacity': ['interpolate', ['linear'], ['zoom'], 2.4, 0, 3.4, 0.86],
      },
    },
    {
      id: 'rivers',
      type: 'line',
      source: 'lines',
      'source-layer': 'waterway',
      filter: ['==', field('class'), 'river'],
      paint: { 'line-color': '#2b5b86', 'line-width': width(0.4, 1.4) },
    },
    {
      id: 'borders',
      type: 'line',
      source: 'lines',
      'source-layer': 'boundary',
      filter: ['all', national, onLand, ['!', isDisputed]],
      paint: { 'line-color': BORDER, 'line-width': width(0.6, 1.5), 'line-opacity': 0.75 },
    },
    {
      id: 'disputed-borders',
      type: 'line',
      source: 'lines',
      'source-layer': 'boundary',
      filter: ['all', national, onLand, isDisputed],
      paint: {
        'line-color': BORDER,
        'line-width': width(0.6, 1.5),
        'line-opacity': 0.75,
        'line-dasharray': [3, 2],
      },
    },
  ],
});

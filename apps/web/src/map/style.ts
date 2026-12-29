import type { ExpressionSpecification, StyleSpecification } from 'maplibre-gl';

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

const nationalBorder = { 'line-color': '#8db2d6', 'line-width': width([0, 0.6], [3, 1.1], [8, 2]) };

/**
 * A flat, dark map without a single name, because a name would give the answer away.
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
  ],
};

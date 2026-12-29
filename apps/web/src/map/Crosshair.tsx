import type { LatLon } from '@wikiplace/core';
import type { Map as MapLibre } from 'maplibre-gl';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { formatPlace } from '../format.ts';
import { CrosshairShape } from './shapes.tsx';

interface Props {
  map: MapLibre;
  pin: LatLon | null;
  onPin: (at: LatLon) => void;
}

interface Point {
  x: number;
  y: number;
}

/** How far one key press moves the crosshair, in pixels. */
const STEP = 32;
const SMALL_STEP = 4;
/** This close to the edge, the map moves instead. */
const MARGIN = 64;

const DIRECTIONS: Partial<Record<string, Point>> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

/**
 * Lets the keyboard place the pin: arrow keys move a crosshair, + and - zoom, Enter pins.
 *
 * The crosshair moves over the map, and isn't fixed to its middle. Zoomed out, the map can't move up
 * or down at all, so a fixed one could never reach the far north.
 */
export function Crosshair({ map, pin, onPin }: Props) {
  const [at, setAt] = useState<Point | null>(null);
  const [message, setMessage] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const moveTo = (point: Point) => {
    setAt(point);
    // Screen readers hear where the crosshair is, once it has stopped for a moment.
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(formatPlace(placeUnder(map, point))), 500);
  };

  const show = useEffectEvent(() => {
    // Clicking the map also gives it focus, but a mouse doesn't need a crosshair.
    if (map.getCanvas().matches(':focus-visible')) moveTo(startingPoint(map, pin));
  });

  const press = useEffectEvent((event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    // Held down, it is still the press that led here from the main button.
    if (event.key === 'Enter' && event.repeat) return;
    const from = at ?? startingPoint(map, pin);
    const direction = DIRECTIONS[event.key];

    if (direction) {
      const step = event.shiftKey ? SMALL_STEP : STEP;
      moveTo(keepInView(map, { x: from.x + direction.x * step, y: from.y + direction.y * step }));
    } else if (event.key === '+' || event.key === '=') {
      map.zoomTo(map.getZoom() + 1, { around: map.unproject([from.x, from.y]) });
    } else if (event.key === '-') {
      map.zoomTo(map.getZoom() - 1, { around: map.unproject([from.x, from.y]) });
    } else if (event.key === 'Enter' || event.key === ' ') {
      const place = placeUnder(map, from);
      setAt(from);
      onPin(place);
      clearTimeout(timer.current);
      setMessage(`Pin placed: ${formatPlace(place)}`);
    } else {
      return;
    }
    event.preventDefault();
  });

  useEffect(() => {
    const canvas = map.getCanvas();
    const hide = () => {
      setAt(null);
      clearTimeout(timer.current);
    };

    canvas.addEventListener('focus', show);
    canvas.addEventListener('blur', hide);
    canvas.addEventListener('keydown', press);
    return () => {
      canvas.removeEventListener('focus', show);
      canvas.removeEventListener('blur', hide);
      canvas.removeEventListener('keydown', press);
      clearTimeout(timer.current);
    };
  }, [map]);

  return (
    <>
      {at && (
        <div className="crosshair" style={{ translate: `${at.x}px ${at.y}px` }}>
          <CrosshairShape />
        </div>
      )}
      <p className={at ? 'map-hint' : 'visually-hidden'} id="map-keys">
        Arrow keys move, + and − zoom, Enter places the pin
      </p>
      <p className="visually-hidden" role="status">
        {message}
      </p>
    </>
  );
}

function placeUnder(map: MapLibre, { x, y }: Point): LatLon {
  const { lat, lng } = map.unproject([x, y]).wrap();
  return { lat, lon: lng };
}

/** The other way round. The world repeats sideways, so this takes the copy nearest to the middle. */
function pointOf(map: MapLibre, { lat, lon }: LatLon): Point {
  const worlds = Math.round((map.getCenter().lng - lon) / 360);
  return map.project([lon + worlds * 360, lat]);
}

/** Starts at the pin if it is in view, and otherwise in the middle. */
function startingPoint(map: MapLibre, pin: LatLon | null): Point {
  const { clientWidth: width, clientHeight: height } = map.getContainer();
  if (pin) {
    const { x, y } = pointOf(map, pin);
    if (x >= 0 && x <= width && y >= 0 && y <= height) return { x, y };
  }
  return { x: width / 2, y: height / 2 };
}

/** Moves the map when the crosshair gets near its edge. Where the map can't move, the crosshair does. */
function keepInView(map: MapLibre, to: Point): Point {
  const { clientWidth: width, clientHeight: height } = map.getContainer();
  const inside = {
    x: Math.min(width - MARGIN, Math.max(MARGIN, to.x)),
    y: Math.min(height - MARGIN, Math.max(MARGIN, to.y)),
  };
  const wanted = { x: to.x - inside.x, y: to.y - inside.y };
  if (wanted.x === 0 && wanted.y === 0) return to;

  const middle = { x: width / 2, y: height / 2 };
  const before = placeUnder(map, middle);
  map.panBy([wanted.x, wanted.y], { animate: false });
  const after = pointOf(map, before);
  const moved = { x: middle.x - after.x, y: middle.y - after.y };

  return {
    x: Math.min(width, Math.max(0, inside.x + wanted.x - moved.x)),
    y: Math.min(height, Math.max(0, inside.y + wanted.y - moved.y)),
  };
}

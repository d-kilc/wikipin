import type { Map as MapLibre } from 'maplibre-gl';
import { useLayoutEffect, useRef } from 'react';
import { type Path, pathOf, type Route } from './route.ts';
import { PinShape, PlaneShape, TargetShape } from './shapes.tsx';

/** On a shorter route than this, in pixels, there is no room for a plane. */
const ROOM_FOR_A_PLANE = 75;

interface Props {
  map: MapLibre;
  routes: readonly Route[];
  /** The one to point out. The others fade. */
  open: Route | undefined;
}

/**
 * Draws every guess as a flight to the real place.
 *
 * This lies over the map as SVG. That way CSS can draw the line and fly the plane, and stops doing so
 * for people who prefer less motion.
 */
export function Routes({ map, routes, open }: Props) {
  const layer = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const flights = routes.map((route, i) => ({
      path: pathOf(route),
      element: layer.current?.children[i] as HTMLElement,
    }));
    const draw = () => {
      for (const { path, element } of flights) drawFlight(map, path, element);
    };

    draw();
    map.on('move', draw);
    return () => {
      map.off('move', draw);
    };
  }, [map, routes]);

  const isOnlyOne = routes.length === 1;
  return (
    <div className="routes" ref={layer} aria-hidden="true">
      {routes.map((route) => (
        <div
          className={isOnlyOne ? 'flight' : 'flight small'}
          data-state={open && (route === open ? 'open' : 'faded')}
          key={`${route.from.lat} ${route.to.lat}`}
        >
          <svg className="flight-line" aria-hidden="true">
            <path pathLength="1" />
            <path pathLength="1" />
          </svg>
          <div className="flight-start">{isOnlyOne && <PinShape />}</div>
          <div className="flight-end">
            <TargetShape />
          </div>
          {isOnlyOne && <PlaneShape />}
        </div>
      ))}
    </div>
  );
}

/** Puts one flight where it belongs on the screen. */
function drawFlight(map: MapLibre, path: Path, element: HTMLElement) {
  // The map repeats itself sideways. Use the copy of the world in the middle of the screen.
  const middle = path[Math.floor(path.length / 2)]?.lon ?? 0;
  const shift = 360 * Math.round((map.getCenter().lng - middle) / 360);

  const points = path.map(({ lat, lon }) => map.project([lon + shift, lat]));
  const [start, end] = [points[0], points.at(-1)];
  if (!start || !end) return;

  const line = `M${points.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`;
  for (const drawn of element.querySelectorAll('.flight-line path')) drawn.setAttribute('d', line);

  const length = points.reduce((sum, point, i) => sum + point.dist(points[i - 1] ?? point), 0);
  element.toggleAttribute('data-short', length < ROOM_FOR_A_PLANE);
  element.style.setProperty('--length', `${length}px`);
  element.style.setProperty('--start', `${start.x}px ${start.y}px`);
  element.style.setProperty('--end', `${end.x}px ${end.y}px`);
  element.style.setProperty('--path', `path("${line}")`);
}

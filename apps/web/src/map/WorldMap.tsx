import 'maplibre-gl/dist/maplibre-gl.css';
import './map.css';
import type { LatLon } from '@wikiplace/core';
import {
  type ErrorEvent,
  Map as MapLibre,
  type MapLibreEvent,
  type MapMouseEvent,
  NavigationControl,
  type Point,
  setWorkerUrl,
} from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { Crosshair } from './Crosshair.tsx';
import { onScreen, showAnswer, showRoutes, showWorld, worldView } from './camera.ts';
import { followPlace } from './followPlace.ts';
import { PlayerPin } from './PlayerPin.tsx';
import { Routes } from './Routes.tsx';
import type { Route } from './route.ts';
import { mapStyle } from './style.ts';

setWorkerUrl(workerUrl);

/** A press this close to a place, in pixels, is meant for it. */
const FINGER = 24;

export interface WorldMapProps {
  /** The player's pin in the open round. */
  pin: LatLon | null;
  /** Called when the player places or moves the pin. Without it, the map is only for looking. */
  onPin: ((at: LatLon) => void) | null;
  /** What to show instead of an open round. The camera moves whenever this list is a new one. */
  routes: readonly Route[];
  /** Which of these routes has the pop-up, if any. */
  open: number | null;
  /** Called when the player presses a place, or anything else, which closes the pop-up. */
  onOpen: ((index: number | null) => void) | null;
  popup: HTMLElement | null;
  /** Whether `onLoad` has been called. */
  isLoaded: boolean;
  /** Called once the whole world can be seen. If that fails, this component throws. */
  onLoad: () => void;
}

/** Everything that needs MapLibre. It is big, so `MapArea` loads this file after the clues. */
export default function WorldMap(props: WorldMapProps) {
  const { pin, onPin, routes, open, onOpen, popup, isLoaded, onLoad } = props;
  const container = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<MapLibre | null>(null);
  const [error, setError] = useState<Error | null>(null);

  /** The routes that the player has moved the map on. From then on, it stays where they put it. */
  const movedOn = useRef<readonly Route[]>(null);
  const answer = popup ? routes[open ?? -1] : undefined;

  const press = useEffectEvent(({ lngLat, point, target }: MapMouseEvent) => {
    onPin?.({ lat: lngLat.lat, lon: lngLat.lng });
    if (!onOpen) return;
    const index = placeAt(target, routes, point);
    // Whoever presses the sea to close a pop-up wants to see what was under it.
    if (index === null) movedOn.current = routes;
    onOpen(index);
  });

  const hover = useEffectEvent(({ point, target }: MapMouseEvent) => {
    const canOpen = onOpen !== null && placeAt(target, routes, point) !== null;
    target.getCanvasContainer().toggleAttribute('data-on-place', canOpen);
  });

  const finishLoading = useEffectEvent(onLoad);

  useEffect(() => {
    if (!container.current) return;
    const created = createMap(container.current);
    // The map listens from its first moment on. Starting after the next render would lose a press.
    created.on('click', (event) => press(event));
    created.on('mousemove', (event) => hover(event));

    const fail = ({ error }: ErrorEvent) => setError(new Error(error.message));
    created.on('error', fail);
    created.on('load', () => {
      // From now on, a part that doesn't load only costs detail.
      created.off('error', fail);
      finishLoading();
    });

    setMap(created);
    return () => {
      setMap(null);
      created.remove();
    };
  }, []);

  useEffect(() => {
    // The world comes first, also when the page opens on a result. MapLibre shows it wherever
    // something closer is missing. Without it, a missing sea would look like land.
    if (!map || !isLoaded) return;
    // The panel beside the map may just have changed its size.
    map.resize();
    if (routes.length === 0) {
      showWorld(map);
      return;
    }

    if (answer) movedOn.current = null;
    if (movedOn.current === routes) return;

    const show = () =>
      answer && popup ? showAnswer(map, answer, popup.offsetHeight) : showRoutes(map, routes);
    show();
    // A smaller window must not lose the flight, unless the player has moved the map. Only their own
    // moves come from an event on the page, which MapLibre leaves out for the mouse wheel.
    const letGo = ({ originalEvent }: MapLibreEvent) => {
      if (!originalEvent) return;
      movedOn.current = routes;
      map.off('resize', show);
    };
    map.on('resize', show);
    map.on('movestart', letGo);
    map.on('wheel', letGo);
    return () => {
      map.off('resize', show);
      map.off('movestart', letGo);
      map.off('wheel', letGo);
    };
  }, [map, isLoaded, routes, answer, popup]);

  useLayoutEffect(() => {
    if (!map || !isLoaded || !popup || !answer) return;
    return followPlace(map, popup, answer);
  }, [map, isLoaded, popup, answer]);

  const canPin = onPin !== null;
  useEffect(() => {
    if (!map || !canPin) return;
    // The crosshair handles the keys instead.
    map.keyboard.disable();
    // Two clicks place the pin, as one does. Zooming as well would move the map from under it.
    map.doubleClickZoom.disable();
    return () => {
      map.keyboard.enable();
      map.doubleClickZoom.enable();
    };
  }, [map, canPin]);

  if (error) throw error;
  return (
    <>
      <div className={canPin ? 'map-canvas can-pin' : 'map-canvas'} ref={container} />
      {map && <Routes map={map} routes={routes} open={answer} />}
      {map && onPin && pin && <PlayerPin map={map} at={pin} onMove={onPin} />}
      {map && onPin && <Crosshair map={map} pin={pin} onPin={onPin} />}
    </>
  );
}

/** Which of these routes leads to the place at this point of the map, if any. */
function placeAt(map: MapLibre, routes: readonly Route[], point: Point): number | null {
  const distances = routes.map(({ to }) => onScreen(map, to).dist(point));
  const nearest = Math.min(...distances);
  return nearest <= FINGER ? distances.indexOf(nearest) : null;
}

function createMap(container: HTMLElement): MapLibre {
  const map = new MapLibre({
    container,
    style: mapStyle,
    ...worldView(container),
    minZoom: -1,
    // A phone then shows about 30 km. Going closer wouldn't help, because 25 km off is a full score.
    maxZoom: 10,
    attributionControl: { compact: false },
    // Fingers slip a little. With the normal 3 pixels, some taps would drag the map instead.
    clickTolerance: 8,
    // North is always up, as on a paper map.
    dragRotate: false,
    pitchWithRotate: false,
    touchPitch: false,
  });
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();
  map.addControl(new NavigationControl({ showCompass: false }), 'bottom-right');

  // Without this role, screen readers keep the arrow keys for themselves.
  const canvas = map.getCanvas();
  canvas.setAttribute('role', 'application');
  canvas.setAttribute('aria-label', 'World map');
  canvas.setAttribute('aria-describedby', 'map-keys');
  return map;
}

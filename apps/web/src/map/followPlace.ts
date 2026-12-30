import type { Map as MapLibre } from 'maplibre-gl';
import { onScreen } from './camera.ts';
import { popupAt, sideOf } from './popup.ts';
import type { Route } from './route.ts';

/** Keeps a pop-up next to the place that a flight goes to. Returns how to stop that. */
export function followPlace(map: MapLibre, popup: HTMLElement, route: Route): () => void {
  const move = () => {
    const { clientWidth, clientHeight } = map.getContainer();
    const { side, left, top, tip } = popupAt(
      onScreen(map, route.to),
      { width: popup.offsetWidth, height: popup.offsetHeight },
      { width: clientWidth, height: clientHeight },
      sideOf(route),
    );
    popup.dataset.side = side;
    popup.style.translate = `${Math.round(left)}px ${Math.round(top)}px`;
    popup.style.setProperty('--tip', `${Math.round(tip)}px`);
  };

  move();
  map.on('move', move);
  return () => {
    map.off('move', move);
  };
}

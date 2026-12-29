import type { LatLon } from '@wikiplace/core';
import { type Map as MapLibre, Marker } from 'maplibre-gl';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { formatPlace } from '../format.ts';
import { PinShape } from './shapes.tsx';

interface Props {
  map: MapLibre;
  at: LatLon;
  onMove: (at: LatLon) => void;
}

/** The pin while the round is open. MapLibre moves it with the map and lets a mouse drag it. */
export function PlayerPin({ map, at, onMove }: Props) {
  const [marker] = useState(() => {
    const element = document.createElement('div');
    element.className = 'player-pin';
    element.setAttribute('role', 'img');
    // The map would take a click on the pin for a new place, a little north of the old one.
    element.addEventListener('click', (event) => event.stopPropagation());
    return new Marker({ element, anchor: 'bottom', draggable: true });
  });

  useEffect(() => {
    const drop = () => {
      const { lat, lng } = marker.getLngLat();
      onMove({ lat, lon: lng });
    };
    // Over the panel or outside the window, MapLibre itself doesn't notice that the mouse lets go.
    const letGo = () => map.fire('mouseup');
    marker.on('dragend', drop);
    window.addEventListener('mouseup', letGo);
    return () => {
      marker.off('dragend', drop);
      window.removeEventListener('mouseup', letGo);
    };
  }, [map, marker, onMove]);

  useEffect(() => {
    marker.setLngLat([at.lon, at.lat]);
    marker.getElement().setAttribute('aria-label', `Your pin: ${formatPlace(at)}`);
    marker.addTo(map);
  }, [marker, map, at]);

  useEffect(
    () => () => {
      marker.remove();
    },
    [marker],
  );

  return createPortal(<PinShape />, marker.getElement());
}

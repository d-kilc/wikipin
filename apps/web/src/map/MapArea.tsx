import { Component, lazy, type ReactNode, Suspense, useState } from 'react';
import type { WorldMapProps } from './WorldMap.tsx';

const WorldMap = lazy(() => import('./WorldMap.tsx'));

/** The place for the map. It is on the first screen, and the map itself loads after that. */
export function MapArea(props: Omit<WorldMapProps, 'onLoad'>) {
  const [isLoaded, setLoaded] = useState(false);

  return (
    <div className="map">
      <MapBoundary>
        {!isLoaded && <p className="map-note loading">Loading the map</p>}
        <Suspense>
          <WorldMap {...props} onLoad={() => setLoaded(true)} />
        </Suspense>
      </MapBoundary>
    </div>
  );
}

/** Catches a map that can't be downloaded or drawn. React needs a class for that. */
class MapBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    return this.state.failed ? <MapProblem /> : this.props.children;
  }
}

function MapProblem() {
  const canDraw = document.createElement('canvas').getContext('webgl2') !== null;

  // Browsers remember a failed download, so only a new page can try again. The round is saved.
  return (
    <div className="map-note" role="alert">
      {canDraw ? (
        <p>The map didn’t load.</p>
      ) : (
        <p>This browser can’t draw the map, because WebGL 2 is missing or turned off.</p>
      )}
      <button className="button" type="button" onClick={() => location.reload()}>
        Reload the page
      </button>
    </div>
  );
}

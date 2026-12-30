import { Component, lazy, type ReactNode, type Ref, Suspense, useState } from 'react';
import { LabelsSwitch } from './LabelsSwitch.tsx';
import type { WorldMapProps } from './WorldMap.tsx';

const WorldMap = lazy(() => import('./WorldMap.tsx'));

interface Props extends Omit<WorldMapProps, 'isLoaded' | 'onLoad'> {
  ref: Ref<HTMLDivElement>;
  onLabels: (isOn: boolean) => void;
}

/** The place for the map. It is on the first screen, and the map itself loads after that. */
export function MapArea({ ref, onLabels, ...props }: Props) {
  const [isLoaded, setLoaded] = useState(false);

  return (
    <div className="map" ref={ref}>
      <MapBoundary>
        {!isLoaded && (
          <div className="map-note loading">
            <p>Loading the map</p>
            <ReloadButton />
          </div>
        )}
        {isLoaded && <LabelsSwitch isOn={props.hasLabels} onChange={onLabels} />}
        <Suspense>
          <WorldMap {...props} isLoaded={isLoaded} onLoad={() => setLoaded(true)} />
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

  return (
    <div className="map-note" role="alert">
      {canDraw ? (
        <p>The map didn’t load.</p>
      ) : (
        <p>This browser can’t draw the map, because WebGL 2 is missing or turned off.</p>
      )}
      <ReloadButton />
    </div>
  );
}

/** Browsers remember a failed download, so only a new page can try again. The round is saved. */
function ReloadButton() {
  return (
    <button className="button" type="button" onClick={() => location.reload()}>
      Reload the page
    </button>
  );
}

import { useCallback, useState } from 'react';
import { rememberLabels, wantsLabels } from './storage.ts';

/** Whether the map shows names. The browser remembers what the player chose. */
export function useLabels() {
  const [hasLabels, setLabels] = useState(wantsLabels);

  const changeLabels = useCallback((isOn: boolean) => {
    setLabels(isOn);
    rememberLabels(isOn);
  }, []);

  return [hasLabels, changeLabels] as const;
}

interface Props {
  isOn: boolean;
  onChange: (isOn: boolean) => void;
}

/** Shows or hides the names on the map. It comes before the map, so Tab goes from there to the panel. */
export function LabelsSwitch({ isOn, onChange }: Props) {
  return (
    <button
      className="labels-switch"
      type="button"
      role="switch"
      aria-checked={isOn}
      onClick={() => onChange(!isOn)}
    >
      Labels
    </button>
  );
}

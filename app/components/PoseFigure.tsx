const JOINTS: Array<[number, number]> = [
  [90, 94.5], [114.5, 63.9], [128.1, 26.5], [85.9, 162.5], [91.7, 215.2], [85.9, 257.7],
];

const LABELS: Array<[string, number, number]> = [
  ["Elbow angle", 121, 64],
  ["Torso lean", 92, 128],
  ["Knee angle", 98, 215],
  ["Drift", 107, 271],
];

/** A shooter at release, drawn from the side, with the joints ShotLab tracks. */
export function PoseFigure() {
  return (
    <svg
      className="hero-figure"
      viewBox="0 0 250 292"
      role="img"
      aria-label="A shooter at release, with the elbow angle, torso lean, knee angle and drift marked"
    >
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <g stroke="var(--paper-4)" strokeWidth="6.5" opacity="0.55">
          <polyline points="90,94.5 111.1,74.1 123.3,46.9" />
          <polyline points="85.9,162.5 81.5,215.2 73,256 86.6,269.6" />
        </g>
        <g stroke="currentColor" strokeWidth="9">
          <polyline points="90,94.5 114.5,63.9 128.1,26.5" />
          <polyline points="90,94.5 85.9,162.5 91.7,215.2 85.9,257.7 101.9,271.3" />
        </g>
        <circle cx="94.1" cy="63.9" r="15.6" fill="currentColor" />
        <path d="M102.6 78.7A19 19 0 0 1 121 46" stroke="var(--orange)" strokeWidth="3" />
        <path d="M28 287H152" stroke="var(--line-strong)" strokeWidth="2" />
        {LABELS.map(([label, x, y]) => (
          <path key={label} d={`M${x} ${y}H152`} stroke="var(--paper-4)" strokeWidth="1" />
        ))}
      </g>
      <g fill="var(--orange)" stroke="var(--panel)" strokeWidth="2">
        {JOINTS.map(([x, y]) => <circle key={`${x},${y}`} cx={x} cy={y} r="6" />)}
      </g>
      <g fill="var(--paper-2)" fontSize="14">
        {LABELS.map(([label, , y]) => <text key={label} x="158" y={y + 5}>{label}</text>)}
      </g>
    </svg>
  );
}

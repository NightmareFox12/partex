const CENTER = 300

function ring(count: number, radius: number, offset = 0) {
  return Array.from({ length: count }, (_, i) => {
    const angle = ((i * 360) / count + offset) * (Math.PI / 180)
    return {
      cx: CENTER + radius * Math.cos(angle),
      cy: CENTER + radius * Math.sin(angle),
    }
  })
}

const VENT_HOLES = [...ring(18, 200), ...ring(18, 175, 7), ...ring(18, 150, 14)]
const LUG_HOLES = ring(5, 72, -90)

/** Plano técnico de un disco de freno con su mordaza. Decorativo. */
export function BrakeDiscDrawing({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 600 640"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      className={className}
      aria-hidden="true"
    >
      <g strokeDasharray="14 5 3 5" opacity="0.45">
        <path d="M300 30V570M30 300H570" />
        <circle cx={CENTER} cy={CENTER} r="72" />
      </g>

      <circle cx={CENTER} cy={CENTER} r="225" strokeWidth="3" />
      <circle cx={CENTER} cy={CENTER} r="218" opacity="0.5" />
      <circle cx={CENTER} cy={CENTER} r="125" />
      <circle cx={CENTER} cy={CENTER} r="112" strokeWidth="2.5" />
      <circle cx={CENTER} cy={CENTER} r="40" strokeWidth="2.5" />
      {VENT_HOLES.map((hole, i) => (
        <circle key={i} {...hole} r="6" />
      ))}
      {LUG_HOLES.map((hole, i) => (
        <circle key={i} {...hole} r="11" strokeWidth="2.5" />
      ))}

      {/* Mordaza: sector anular de -35° a 35° */}
      <path
        d="M501 159A245 245 0 0 1 501 441L407 375A130 130 0 0 0 407 225Z"
        className="fill-primary"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <circle cx="478" cy="255" r="24" strokeWidth="2" />
      <circle cx="478" cy="345" r="24" strokeWidth="2" />

      {/* Cota del diámetro */}
      <g opacity="0.8">
        <path d="M75 320V612M525 320V612" opacity="0.5" />
        <path d="M75 600H252M348 600H525" />
        <path d="M87 594L75 600L87 606M513 594L525 600L513 606" />
        <text
          x="300"
          y="606"
          textAnchor="middle"
          fill="currentColor"
          stroke="none"
          fontSize="18"
        >
          Ø 280 mm
        </text>
      </g>
    </svg>
  )
}

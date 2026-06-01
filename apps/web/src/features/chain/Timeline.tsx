/**
 * الخط الزمني للرواة. Geometry: W=560, PAD=110, BH=26, G=6, gridlines every
 * 50 years. Colors tokenized; years in mono, names/legend in Naskh.
 */
import type { AnalyzedLink } from '../../engine'
import { chainNodes, gradeColor, verbColor } from './chainColors'

const W = 560
const PAD = 110
const TW = W - PAD - 20
const BH = 26
const G = 6
const NASKH = "'Cairo',system-ui,sans-serif"
const MONO = "'IBM Plex Mono',monospace"

interface TimelineProps {
  links: readonly AnalyzedLink[]
}

export function Timeline({ links }: TimelineProps) {
  const nodes = chainNodes(links)
  if (!nodes.length) return null

  const valid = nodes.filter((n) => n.birth != null && n.death != null)
  if (!valid.length) {
    return (
      <p className="muted mini" style={{ padding: 10 }}>
        لا تتوفر بيانات تاريخية كافية
      </p>
    )
  }

  const minY = Math.min(...valid.map((n) => n.birth!))
  const maxY = Math.max(...valid.map((n) => n.death!))
  const span = maxY - minY || 1
  const H = valid.length * (BH + G) + 50
  const xp = (yr: number): number => PAD + ((yr - minY) / span) * TW

  const body: React.ReactNode[] = []

  // gridlines every 50 years
  for (let yr = Math.ceil(minY / 50) * 50; yr <= maxY; yr += 50) {
    const x = xp(yr)
    body.push(
      <line
        key={`grid-${yr}`}
        x1={x}
        y1={18}
        x2={x}
        y2={H - 10}
        stroke="var(--viz-rule)"
        strokeWidth={1}
      />,
    )
    body.push(
      <text
        key={`gridlbl-${yr}`}
        x={x}
        y={13}
        textAnchor="middle"
        fontFamily={MONO}
        fontSize={8}
        fill="var(--viz-muted)"
      >
        {yr}هـ
      </text>,
    )
  }

  valid.forEach((n, i) => {
    const y1 = 25 + i * (BH + G)
    const x1 = xp(n.birth!)
    const x2 = xp(n.death!)
    const bw = Math.max(4, x2 - x1)
    const xT = xp(n.birth! + 15)
    const gv = n.gradeValue ?? 0.5
    const c = gradeColor(gv)
    const tw = Math.max(2, x2 - xT)
    const lx = Math.max(x1, 2)

    body.push(
      <g key={`life-${i}`}>
        <rect
          x={x1}
          y={y1}
          width={bw}
          height={BH}
          rx={5}
          fill={c.bg}
          stroke={c.stroke}
          strokeWidth={1.2}
          opacity={0.9}
        />
        <rect x={xT} y={y1 + 5} width={tw} height={BH - 10} rx={4} fill={c.stroke} opacity={0.35} />
        <text x={lx} y={y1 + 18} fontFamily={NASKH} fontSize={11} fill={c.text} fontWeight={700}>
          {n.name.slice(0, 16)}
        </text>
      </g>,
    )
  })

  // تداخل اللقاء entre رواة consecutivos
  for (let i = 0; i < valid.length - 1; i++) {
    const s = valid[i]!
    const t = valid[i + 1]!
    const os = Math.max(s.birth! + 15, t.birth!)
    const oe = Math.min(s.death!, t.death!)
    if (os < oe) {
      const yMid = 25 + i * (BH + G) + BH + G / 2
      const xs = xp(os)
      const xe = xp(oe)
      const lo = links[i]!
      const vc = verbColor(lo.verb, lo.tadlisIssue === 'bad')
      body.push(
        <g key={`overlap-${i}`}>
          <rect
            x={xs}
            y={yMid - 3}
            width={xe - xs}
            height={6}
            rx={3}
            fill="var(--grade-sahih)"
            opacity={0.4}
          />
          <rect x={xs} y={yMid - 3} width={xe - xs} height={6} rx={3} fill={vc} opacity={0.3} />
        </g>,
      )
    }
  }

  // legend
  body.push(
    <g key="legend">
      <rect
        x={PAD}
        y={H - 14}
        width={12}
        height={8}
        rx={2}
        fill="var(--grade-sahih)"
        opacity={0.35}
      />
      <text x={PAD + 16} y={H - 7} fontFamily={NASKH} fontSize={9} fill="var(--viz-muted)">
        فترة التدريس
      </text>
      <rect
        x={PAD + 100}
        y={H - 14}
        width={12}
        height={8}
        rx={2}
        fill="var(--grade-sahih)"
        opacity={0.4}
      />
      <text x={PAD + 116} y={H - 7} fontFamily={NASKH} fontSize={9} fill="var(--viz-muted)">
        تداخل اللقاء
      </text>
    </g>,
  )

  return (
    <div style={{ overflowX: 'auto' }}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        style={{ display: 'block', minWidth: W }}
        role="img"
        aria-label="الخط الزمني للرواة"
      >
        {body}
      </svg>
    </div>
  )
}

/**
 * Mخطط العنكبوت (radar) de los 5 criterios. Port literal de visualizer.js:156-207.
 * Geometría: W=H=280, R=100, off=-π/2.
 */
import type { Breakdown } from '../../engine'

const W = 280
const H = 280
const cx = W / 2
const cy = H / 2
const R = 100
const FONT = 'Cairo,Arial'

interface RadarProps {
  breakdown: Breakdown | null
}

export function Radar({ breakdown }: RadarProps) {
  if (!breakdown) return null

  const axes = [
    { label: 'اللقاء', val: breakdown.meet },
    { label: 'الرجال', val: breakdown.rijalScore },
    { label: 'الصيغ', val: breakdown.isnadIntegrity },
    { label: 'المتن', val: breakdown.mScore },
    { label: 'إضافي', val: breakdown.extras },
  ]
  const N = axes.length
  const step = (2 * Math.PI) / N
  const off = -Math.PI / 2
  const pt = (i: number, r: number): [number, number] => [
    cx + r * Math.cos(off + i * step),
    cy + r * Math.sin(off + i * step),
  ]

  const grid: React.ReactNode[] = []
  ;[0.25, 0.5, 0.75, 1].forEach((f, gi) => {
    const pts = Array.from({ length: N }, (_, i) => pt(i, R * f).join(',')).join(' ')
    grid.push(
      <polygon
        key={`ring-${gi}`}
        points={pts}
        fill="none"
        stroke="#222a45"
        strokeWidth={f === 1 ? 1.5 : 1}
      />,
    )
    grid.push(
      <text
        key={`ringlbl-${gi}`}
        x={cx + R * f + 3}
        y={cy + 4}
        fontFamily={FONT}
        fontSize={8}
        fill="#3a4a7a"
      >
        {Math.round(f * 100)}
      </text>,
    )
  })

  const axesEls: React.ReactNode[] = []
  axes.forEach((ax, i) => {
    const [xe, ye] = pt(i, R)
    const [xl, yl] = pt(i, R + 20)
    const anc = xl < cx - 8 ? 'end' : xl > cx + 8 ? 'start' : 'middle'
    const ly = yl > cy + 8 ? yl + 5 : yl < cy - 8 ? yl - 3 : yl + 4
    axesEls.push(
      <line key={`axis-${i}`} x1={cx} y1={cy} x2={xe} y2={ye} stroke="#2a335c" strokeWidth={1} />,
    )
    axesEls.push(
      <text
        key={`axislbl-${i}`}
        x={xl}
        y={ly}
        textAnchor={anc}
        fontFamily={FONT}
        fontSize={12}
        fontWeight={700}
        fill="#9fb0d9"
      >
        {ax.label}
      </text>,
    )
  })

  const dataPts = axes.map((ax, i) => pt(i, R * Math.max(0, ax.val || 0)).join(',')).join(' ')

  const dataDots: React.ReactNode[] = []
  axes.forEach((ax, i) => {
    const [x, y] = pt(i, R * Math.max(0, ax.val || 0))
    const pctStr = `${Math.round((ax.val || 0) * 100)}%`
    const [lx, ly] = pt(i, R * Math.max(0, ax.val || 0) * 0.7 + 8)
    dataDots.push(
      <circle
        key={`dot-${i}`}
        cx={x}
        cy={y}
        r={5}
        fill="#6aa0ff"
        stroke="#0e1320"
        strokeWidth={2}
      />,
    )
    dataDots.push(
      <text
        key={`dotlbl-${i}`}
        x={lx}
        y={ly + 4}
        textAnchor="middle"
        fontFamily={FONT}
        fontSize={9}
        fill="#a0c4ff"
        fontWeight={700}
      >
        {pctStr}
      </text>,
    )
  })

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={W}
      height={H}
      viewBox={`0 0 ${W} ${H}`}
      style={{ display: 'block', margin: 'auto' }}
      role="img"
      aria-label="مخطط المعايير الخمسة"
    >
      {grid}
      {axesEls}
      <polygon points={dataPts} fill="#6aa0ff25" stroke="#6aa0ff" strokeWidth={2.5} />
      {dataDots}
    </svg>
  )
}

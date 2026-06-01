/**
 * الخريطة الجغرافية المبسّطة. Exact CITY_SVG coordinates and MAP/SEA polygons.
 * W=480, H=320. Colors tokenized to a sepia map that themes light/dark.
 */
import type { AnalyzedLink } from '../../engine'
import { chainNodes, verbColor } from './chainColors'

const W = 480
const H = 320
const NASKH = "'Cairo',system-ui,sans-serif"
const MONO = "'IBM Plex Mono',monospace"

interface CityPoint {
  x: number
  y: number
}

const CITY_SVG: Readonly<Record<string, CityPoint>> = {
  المدينة: { x: 240, y: 215 },
  مكة: { x: 222, y: 238 },
  الكوفة: { x: 290, y: 170 },
  البصرة: { x: 308, y: 185 },
  دمشق: { x: 262, y: 148 },
  بغداد: { x: 300, y: 162 },
  الري: { x: 342, y: 143 },
  خراسان: { x: 382, y: 138 },
  نيسابور: { x: 372, y: 132 },
  مصر: { x: 218, y: 192 },
  اليمن: { x: 258, y: 268 },
  الشام: { x: 262, y: 148 },
  بخارى: { x: 402, y: 124 },
  سمرقند: { x: 418, y: 118 },
  أصفهان: { x: 346, y: 155 },
  الأندلس: { x: 95, y: 128 },
  هراة: { x: 390, y: 140 },
  مرو: { x: 374, y: 128 },
}

const MAP =
  '210,82 280,58 365,65 425,88 455,118 448,155 415,198 395,242 350,275 300,288 258,292 225,282 192,268 162,248 142,218 136,190 146,162 168,130 190,104'
const SEA = '100,60 90,180 110,240 150,270 100,300 80,300 60,250 65,180 80,100'

interface GeoRouteProps {
  links: readonly AnalyzedLink[]
}

export function GeoRoute({ links }: GeoRouteProps) {
  const nodes = chainNodes(links)
  if (!nodes.length) return null

  const route = nodes.filter((n) => n.city && CITY_SVG[n.city])
  const body: React.ReactNode[] = []

  // مسار التسلسل (Bézier curves between consecutive cities)
  for (let i = 0; i < route.length - 1; i++) {
    const c1 = CITY_SVG[route[i]!.city!]!
    const c2 = CITY_SVG[route[i + 1]!.city!]!
    const link = links[i]
    const vc = verbColor(link?.verb, link?.tadlisIssue === 'bad')
    const mx = (c1.x + c2.x) / 2
    const my = Math.min(c1.y, c2.y) - 20
    body.push(
      <g key={`route-${i}`}>
        <path
          d={`M${c1.x},${c1.y} Q${mx},${my} ${c2.x},${c2.y}`}
          fill="none"
          stroke={vc}
          strokeWidth={2}
          strokeDasharray="6,3"
          opacity={0.85}
        />
        <circle cx={mx} cy={my} r={8} fill={vc} fillOpacity={0.14} stroke={vc} strokeWidth={1} />
        <text x={mx} y={my + 4} textAnchor="middle" fontFamily={MONO} fontSize={8} fill={vc}>
          {i + 1}
        </text>
      </g>,
    )
  }

  // نقاط المدن
  const usedCities = [...new Set(nodes.map((n) => n.city).filter((c): c is string => Boolean(c)))]
  usedCities.forEach((city) => {
    const p = CITY_SVG[city]
    if (!p) return
    const isRoute = route.some((n) => n.city === city)
    const r = isRoute ? 7 : 3.5
    body.push(
      <g key={`city-${city}`}>
        <circle
          cx={p.x}
          cy={p.y}
          r={r}
          fill={isRoute ? 'var(--accent-2)' : 'var(--viz-map-stroke)'}
          stroke={isRoute ? 'var(--paper-raised)' : 'var(--viz-map-stroke)'}
          strokeWidth={isRoute ? 2 : 1}
        />
        {isRoute ? (
          <text x={p.x + 11} y={p.y + 4} fontFamily={NASKH} fontSize={11} fill="var(--ink-soft)">
            {city}
          </text>
        ) : null}
      </g>,
    )
  })

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${W} ${H}`}
      style={{ width: '100%', height: 'auto', borderRadius: 8 }}
      role="img"
      aria-label="المسار الجغرافي للرواية"
    >
      <rect width={W} height={H} fill="var(--paper-sunken)" rx={8} />
      <polygon points={SEA} fill="var(--viz-map-sea)" opacity={0.8} />
      <polygon
        points={MAP}
        fill="var(--viz-map-land)"
        stroke="var(--viz-map-stroke)"
        strokeWidth={2}
      />
      {body}
      <rect
        x={10}
        y={10}
        width={120}
        height={24}
        rx={6}
        fill="var(--paper-raised)"
        stroke="var(--rule)"
        strokeWidth={1}
      />
      <text
        x={70}
        y={26}
        textAnchor="middle"
        fontFamily={NASKH}
        fontSize={12}
        fill="var(--ink-muted)"
      >
        مسار الرواية
      </text>
    </svg>
  )
}

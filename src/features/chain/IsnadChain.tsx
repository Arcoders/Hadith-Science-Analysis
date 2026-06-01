/**
 * مخطط السند الرأسي (SVG). Geometry preserved exactly: W=360, NH=76, GAP=52,
 * NW=300. Colors are themeable tokens (see chainColors); alpha tints use
 * fill-opacity rather than hex-append so they resolve with CSS variables.
 *
 * `onNarratorClick` is optional (wired to the راوي modal).
 */
import type { AnalyzedLink, NarratorRecord } from '../../engine'
import { TABAQAT } from '../../engine'
import { chainNodes, gradeColor, verbColor, meetColor } from './chainColors'

const W = 360
const NH = 76
const GAP = 52
const NW = 300
const NX = (W - NW) / 2

const NASKH = "'Cairo',system-ui,sans-serif"
const UI = "'Cairo',system-ui,sans-serif"
const MONO = "'IBM Plex Mono',monospace"

interface IsnadChainProps {
  links: readonly AnalyzedLink[]
  onNarratorClick?: ((n: NarratorRecord) => void) | undefined
}

export function IsnadChain({ links, onNarratorClick }: IsnadChainProps) {
  const nodes = chainNodes(links)
  if (!nodes.length) {
    return (
      <p className="muted" style={{ textAlign: 'center', padding: 30 }}>
        حلّل إسناداً أولاً لعرض المخطط
      </p>
    )
  }

  const totalH = nodes.length * (NH + GAP) + GAP + 90
  const markers: React.ReactNode[] = []
  const body: React.ReactNode[] = []

  nodes.forEach((n, i) => {
    const y = GAP + i * (NH + GAP)
    const gv = n.gradeValue ?? 0.5
    const c = gradeColor(gv)
    const tab = TABAQAT[n.layer || 0] || ''
    const deathStr = n.death != null ? `ت ${n.death}هـ` : ''
    const cityStr = n.city || ''
    const meta = [cityStr, deathStr].filter(Boolean).join(' • ')
    const pctv = Math.round(gv * 100)
    const unkn = n.__unknown ? ' ؟' : ''
    const shortName = n.name.length > 22 ? `${n.name.slice(0, 21)}…` : n.name

    body.push(
      <g
        key={`node-${i}`}
        className="nnode"
        style={{ cursor: onNarratorClick ? 'pointer' : 'default' }}
        onClick={onNarratorClick ? () => onNarratorClick(n) : undefined}
      >
        <rect
          x={NX}
          y={y}
          width={NW}
          height={NH}
          rx={8}
          fill={c.bg}
          stroke={c.stroke}
          strokeWidth={1.5}
        />
        <text
          x={W / 2}
          y={y + 24}
          textAnchor="middle"
          fontFamily={NASKH}
          fontSize={15}
          fontWeight={700}
          fill={c.text}
        >
          {shortName}
          {unkn}
        </text>
        {tab ? (
          <text
            x={W / 2}
            y={y + 41}
            textAnchor="middle"
            fontFamily={UI}
            fontSize={10}
            fill="var(--viz-muted)"
          >
            {tab}
          </text>
        ) : null}
        {meta ? (
          <text
            x={W / 2}
            y={y + 58}
            textAnchor="middle"
            fontFamily={UI}
            fontSize={10}
            fill="var(--viz-muted)"
          >
            {meta}
          </text>
        ) : null}
        <rect
          x={NX + NW - 52}
          y={y + 6}
          width={48}
          height={20}
          rx={6}
          fill={c.stroke}
          fillOpacity={0.12}
          stroke={c.stroke}
          strokeWidth={1}
        />
        <text
          x={NX + NW - 28}
          y={y + 19}
          textAnchor="middle"
          fontFamily={MONO}
          fontSize={10}
          fill={c.stroke}
          fontWeight={700}
        >
          {pctv}%
        </text>
      </g>,
    )

    if (i < nodes.length - 1) {
      const link = links[i]!
      const verb = link.verb || 'عن'
      const isTad = link.tadlisIssue === 'bad'
      const vc = verbColor(verb, isTad)
      const meetPct = Math.round((link.meetProb || 0) * 100)
      const meetC = meetColor(link.meetStatus)
      const y1 = y + NH + 2
      const y2 = y + NH + GAP - 6
      const mid = (y1 + y2) / 2
      const mId = `m${i}`
      const vw = Math.max(56, verb.length * 11 + 18)

      markers.push(
        <marker
          key={mId}
          id={mId}
          markerWidth={10}
          markerHeight={7}
          refX={8}
          refY={3.5}
          orient="auto"
        >
          <polygon points="0 0,10 3.5,0 7" fill={vc} />
        </marker>,
      )

      body.push(
        <g key={`arrow-${i}`}>
          <line
            x1={W / 2}
            y1={y1}
            x2={W / 2}
            y2={y2}
            stroke={vc}
            strokeWidth={2.5}
            strokeDasharray={isTad ? '6,3' : undefined}
            markerEnd={`url(#${mId})`}
          />
          <rect
            x={W / 2 + 10}
            y={mid - 11}
            width={vw}
            height={22}
            rx={8}
            fill="var(--paper-raised)"
            stroke={vc}
            strokeWidth={1}
          />
          <text
            x={W / 2 + 10 + vw / 2}
            y={mid + 5}
            textAnchor="middle"
            fontFamily={NASKH}
            fontSize={12}
            fill={vc}
            fontWeight={700}
          >
            {verb}
          </text>
          <rect
            x={W / 2 - 54}
            y={mid - 11}
            width={42}
            height={22}
            rx={8}
            fill={meetC}
            fillOpacity={0.1}
            stroke={meetC}
            strokeWidth={1}
          />
          <text
            x={W / 2 - 33}
            y={mid + 5}
            textAnchor="middle"
            fontFamily={MONO}
            fontSize={10}
            fill={meetC}
            fontWeight={700}
          >
            {meetPct}%
          </text>
        </g>,
      )
    }
  })

  // النبي ﷺ
  const propY = GAP + nodes.length * (NH + GAP)
  markers.push(
    <marker
      key="mprop"
      id="mprop"
      markerWidth={10}
      markerHeight={7}
      refX={8}
      refY={3.5}
      orient="auto"
    >
      <polygon points="0 0,10 3.5,0 7" fill="var(--viz-prophet)" />
    </marker>,
  )
  body.push(
    <g key="prophet">
      <line
        x1={W / 2}
        y1={GAP + (nodes.length - 1) * (NH + GAP) + NH + 2}
        x2={W / 2}
        y2={propY + 20 - 34}
        stroke="var(--viz-prophet)"
        strokeWidth={2.5}
        markerEnd="url(#mprop)"
      />
      <circle
        cx={W / 2}
        cy={propY + 24}
        r={34}
        fill="var(--paper-sunken)"
        stroke="var(--viz-prophet)"
        strokeWidth={2}
      />
      <text
        x={W / 2}
        y={propY + 18}
        textAnchor="middle"
        fontFamily={NASKH}
        fontSize={14}
        fontWeight={700}
        fill="var(--viz-prophet)"
      >
        النبي
      </text>
      <text
        x={W / 2}
        y={propY + 36}
        textAnchor="middle"
        fontFamily={NASKH}
        fontSize={13}
        fill="var(--viz-prophet)"
      >
        ﷺ
      </text>
    </g>,
  )

  return (
    <div style={{ overflowY: 'auto', overflowX: 'hidden' }}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="100%"
        viewBox={`0 0 ${W} ${totalH}`}
        style={{ display: 'block', maxWidth: 400, margin: 'auto' }}
      >
        <defs>{markers}</defs>
        {body}
      </svg>
    </div>
  )
}

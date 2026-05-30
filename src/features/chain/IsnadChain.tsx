/**
 * Mخطط السند الرأسي (SVG). Port literal de visualizer.js:35-151.
 * Geometría exacta preservada: W=360, NH=76, GAP=52, NW=300.
 *
 * `onNarratorClick` es opcional (F9 lo cablea al modal del راوي).
 */
import type { AnalyzedLink, NarratorRecord } from '../../engine'
import { TABAQAT } from '../../engine'
import { chainNodes, gradeColor, verbColor } from './chainColors'

const W = 360
const NH = 76
const GAP = 52
const NW = 300
const NX = (W - NW) / 2

const FONT = 'Cairo,Arial'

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
          rx={12}
          fill={c.bg}
          stroke={c.stroke}
          strokeWidth={1.8}
        />
        <text
          x={W / 2}
          y={y + 24}
          textAnchor="middle"
          fontFamily={FONT}
          fontSize={14}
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
            fontFamily={FONT}
            fontSize={10}
            fill="#5a70a0"
          >
            {tab}
          </text>
        ) : null}
        {meta ? (
          <text
            x={W / 2}
            y={y + 58}
            textAnchor="middle"
            fontFamily={FONT}
            fontSize={10}
            fill="#7a90b9"
          >
            {meta}
          </text>
        ) : null}
        <rect
          x={NX + NW - 52}
          y={y + 6}
          width={48}
          height={20}
          rx={10}
          fill={`${c.stroke}1a`}
          stroke={c.stroke}
          strokeWidth={1}
        />
        <text
          x={NX + NW - 28}
          y={y + 19}
          textAnchor="middle"
          fontFamily={FONT}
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
      const meetC =
        link.meetStatus === 'ok' ? '#3ddc97' : link.meetStatus === 'warn' ? '#ffb703' : '#ef476f'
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
            rx={11}
            fill="#0f1630"
            stroke={vc}
            strokeWidth={1}
          />
          <text
            x={W / 2 + 10 + vw / 2}
            y={mid + 5}
            textAnchor="middle"
            fontFamily={FONT}
            fontSize={11}
            fill={vc}
            fontWeight={600}
          >
            {verb}
          </text>
          <rect
            x={W / 2 - 54}
            y={mid - 11}
            width={42}
            height={22}
            rx={11}
            fill={`${meetC}15`}
            stroke={meetC}
            strokeWidth={1}
          />
          <text
            x={W / 2 - 33}
            y={mid + 5}
            textAnchor="middle"
            fontFamily={FONT}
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
      <polygon points="0 0,10 3.5,0 7" fill="#6aa0ff" />
    </marker>,
  )
  body.push(
    <g key="prophet">
      <line
        x1={W / 2}
        y1={GAP + (nodes.length - 1) * (NH + GAP) + NH + 2}
        x2={W / 2}
        y2={propY + 20 - 34}
        stroke="#6aa0ff"
        strokeWidth={2.5}
        markerEnd="url(#mprop)"
      />
      <circle cx={W / 2} cy={propY + 24} r={34} fill="#0a1428" stroke="#6aa0ff" strokeWidth={2} />
      <text
        x={W / 2}
        y={propY + 18}
        textAnchor="middle"
        fontFamily={FONT}
        fontSize={13}
        fontWeight={700}
        fill="#6aa0ff"
      >
        النبي
      </text>
      <text
        x={W / 2}
        y={propY + 35}
        textAnchor="middle"
        fontFamily={FONT}
        fontSize={12}
        fill="#6aa0ff"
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

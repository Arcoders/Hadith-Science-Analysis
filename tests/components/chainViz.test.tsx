// @vitest-environment jsdom
/**
 * F8 — render tests de las visualizaciones SVG. Verifican geometría (viewBox),
 * conteo de nodos y elementos canónicos (النبي ﷺ, ejes del radar, ciudades).
 *
 * NOTA DE ENTORNO: requiere jsdom (bloqueado en Node < 20.12). Vive en
 * tests/components/ y se excluye del gate local; corre en CI con Node moderno.
 */
import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { IsnadChain } from '../../src/features/chain/IsnadChain'
import { Radar } from '../../src/features/chain/Radar'
import { Timeline } from '../../src/features/chain/Timeline'
import { GeoRoute } from '../../src/features/chain/GeoRoute'
import { NarratorCards } from '../../src/features/chain/NarratorCards'
import { Engine, analyzeHadith, NARRATORS_DB, GOLDEN_ISNAD, GOLDEN_MATN } from '../../src/engine'

const engine = new Engine(NARRATORS_DB)
const result = analyzeHadith(engine, { isnad: GOLDEN_ISNAD, matn: GOLDEN_MATN })
const links = result.links

describe('IsnadChain', () => {
  it('renders an SVG with the legacy viewBox width 360 and the النبي node', () => {
    const { container } = render(<IsnadChain links={links} />)
    const svg = container.querySelector('svg')!
    expect(svg.getAttribute('viewBox')).toMatch(/^0 0 360 /)
    expect(container.textContent).toContain('النبي')
    // one .nnode per narrator
    expect(container.querySelectorAll('.nnode').length).toBe(links.length + 1)
  })

  it('shows the empty hint when no links', () => {
    const { container } = render(<IsnadChain links={[]} />)
    expect(container.textContent).toContain('حلّل إسناداً أولاً')
  })
})

describe('Radar', () => {
  it('renders 280x280 with the 5 axis labels', () => {
    const { container } = render(<Radar breakdown={result.breakdown} />)
    const svg = container.querySelector('svg')!
    expect(svg.getAttribute('viewBox')).toBe('0 0 280 280')
    for (const label of ['اللقاء', 'الرجال', 'الصيغ', 'المتن', 'إضافي']) {
      expect(container.textContent).toContain(label)
    }
  })

  it('renders nothing for null breakdown', () => {
    const { container } = render(<Radar breakdown={null} />)
    expect(container.querySelector('svg')).toBeNull()
  })
})

describe('Timeline', () => {
  it('renders an SVG width 560 (or the no-data hint)', () => {
    const { container } = render(<Timeline links={links} />)
    const svg = container.querySelector('svg')
    if (svg) {
      expect(svg.getAttribute('viewBox')).toMatch(/^0 0 560 /)
    } else {
      expect(container.textContent).toContain('لا تتوفر بيانات تاريخية')
    }
  })
})

describe('GeoRoute', () => {
  it('renders the 480x320 map with the title', () => {
    const { container } = render(<GeoRoute links={links} />)
    const svg = container.querySelector('svg')!
    expect(svg.getAttribute('viewBox')).toBe('0 0 480 320')
    expect(container.textContent).toContain('مسار الرواية')
  })
})

describe('NarratorCards', () => {
  it('renders one card button per narrator', () => {
    const { container } = render(<NarratorCards links={links} />)
    expect(container.querySelectorAll('button').length).toBe(links.length + 1)
  })

  it('fires onNarratorClick when a card is clicked', () => {
    let clicked: string | null = null
    const { container } = render(
      <NarratorCards links={links} onNarratorClick={(n) => (clicked = n.name)} />,
    )
    container.querySelector('button')!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(clicked).not.toBeNull()
  })
})

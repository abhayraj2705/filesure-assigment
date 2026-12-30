import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { fyLabel, money, UNIT_VALUE } from '../engine/format'
import { keptPer100, yearSentence } from '../engine/narrate'
import type { Story, Unit } from '../engine/types'
import { Source } from './Source'

const REVENUE_HEIGHT = 190
const PROFIT_HEIGHT = 96
const UNIT_NAME: Record<Unit, string> = { rupees: '₹', thousands: '₹ thousand', lakhs: '₹ lakh', crores: '₹ crore' }

/** One unit for the whole chart, chosen so the numbers stay short. */
const pickUnit = (max: number): Unit => (max >= 1e9 ? 'crores' : max >= 1e6 ? 'lakhs' : max >= 1e4 ? 'thousands' : 'rupees')

export function Chart({ story, showFiling }: { story: Story; showFiling: (id: string) => void }) {
  const { years } = story
  const [picked, setPicked] = useState(() => years.findLastIndex((y) => y.figures))
  const scroller = useRef<HTMLDivElement>(null)
  const columns = useRef<(HTMLButtonElement | null)[]>([])

  // With many years the chart scrolls sideways. Start at the latest one.
  useEffect(() => { const el = scroller.current; if (el) el.scrollLeft = el.scrollWidth }, [])

  const known = years.flatMap((y) => (y.figures ? [y.figures] : []))
  const unit = pickUnit(Math.max(...known.map((f) => Math.max(Math.abs(f.revenue), Math.abs(f.profit)))))
  const short = (v: number) => {
    const n = Math.abs(v) / UNIT_VALUE[unit]
    const digits = n > 0 && n < 1 ? 1 : 0
    return `${v < 0 ? '−' : ''}${n.toLocaleString('en-IN', { maximumFractionDigits: digits })}`
  }

  const maxRevenue = Math.max(1, ...known.map((f) => f.revenue))
  const maxProfit = Math.max(0, ...known.map((f) => f.profit))
  const maxLoss = Math.max(0, ...known.map((f) => -f.profit))
  const scale = PROFIT_HEIGHT / (maxProfit + maxLoss || 1)
  const zero = maxProfit * scale

  const hasLoss = maxLoss > 0
  const hasCorrected = known.some((f) => f.corrected)
  const hasGap = years.some((y) => !y.figures)
  const hasUnusable = years.some((y) => y.unusable)

  const move = (e: KeyboardEvent, i: number) => {
    const next = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: years.length - 1 }[e.key]
    if (next === undefined || !years[next]) return
    e.preventDefault()
    setPicked(next)
    columns.current[next]?.focus()
  }

  const year = years[picked]!
  const f = year.figures
  const kept = f && keptPer100(f)

  return (
    <section className="wrap" aria-labelledby="money">
      <h2 id="money">Revenue and profit</h2>
      <p className="lead">All amounts in {UNIT_NAME[unit]}. {years.length > 1 && 'Select a year to see its details.'}</p>

      <div className="chart-frame">
      <div className="chart-scroll" ref={scroller}>
        <div className="chart" role="tablist" aria-label="Financial years" style={{ gridTemplateColumns: `repeat(${years.length}, minmax(34px, 1fr))`, maxWidth: years.length < 5 ? years.length * 150 : undefined }}>
          {years.map((y, i) => {
            const g = y.figures
            const h = g ? Math.max(2, (Math.max(0, g.revenue) / maxRevenue) * REVENUE_HEIGHT) : 0
            const p = g ? Math.max(g.profit === 0 ? 0 : 2, Math.abs(g.profit) * scale) : 0
            const name = g
              ? `${fyLabel(y.fy)}: revenue ${money(g.revenue)}, ${g.profit < 0 ? 'loss' : 'profit'} ${money(Math.abs(g.profit))}${g.corrected ? ', unit corrected by us' : ''}`
              : `${fyLabel(y.fy)}: ${y.unusable ? 'accounts could not be used' : 'no accounts'}`
            return (
              <button key={y.fy} ref={(el) => { columns.current[i] = el }} role="tab" id={`tab-${y.fy}`} aria-controls="year-detail"
                aria-selected={i === picked} aria-label={name} tabIndex={i === picked ? 0 : -1}
                className={`column${g ? '' : ' missing'}`} onClick={() => setPicked(i)} onKeyDown={(e) => move(e, i)}>
                {g ? <>
                  <span className="plot" aria-hidden="true" style={{ height: REVENUE_HEIGHT + 22 }}>
                    <span className="value">{short(g.revenue)}</span>
                    <span className={`bar-revenue${g.corrected ? ' corrected' : ''}`} style={{ height: h }} />
                  </span>
                  <span className="plot-profit" aria-hidden="true" style={{ height: PROFIT_HEIGHT + 44 }}>
                    <span className="zero" style={{ top: zero + 22 }} />
                    <span className={`bar-profit${g.profit < 0 ? ' loss' : ''}${g.corrected ? ' corrected' : ''}`}
                      style={{ height: p, top: g.profit < 0 ? zero + 22 : zero + 22 - p }} />
                    <span className="value" style={{ top: g.profit < 0 ? zero + 24 + p : zero + 4 - p }}>{short(g.profit)}</span>
                  </span>
                </> : <>
                  <span className="hole" aria-hidden="true" style={{ height: REVENUE_HEIGHT + 23 }}><span>{y.unusable ? 'Not usable' : 'No accounts'}</span></span>
                  <span className="hole second" aria-hidden="true" style={{ height: PROFIT_HEIGHT + 44 }} />
                </>}
                <span className="year" aria-hidden="true">{years.length > 6 ? <><span className="year-full">{fyLabel(y.fy)}</span><span className="year-short">{`’${String(y.fy % 100).padStart(2, '0')}-${String((y.fy + 1) % 100).padStart(2, '0')}`}</span></> : fyLabel(y.fy)}</span>
              </button>
            )
          })}
        </div>
      </div>
      <span className="row-name" style={{ top: 4 }}>Revenue</span>
      <span className="row-name" style={{ top: REVENUE_HEIGHT + 53 }}>Profit or loss <small>(larger scale)</small></span>
      </div>

      {(hasLoss || hasCorrected || hasGap) && (
        <ul className="key">
          <li><i className="swatch revenue" />Revenue</li>
          <li><i className="swatch profit" />Profit</li>
          {hasLoss && <li><i className="swatch loss" />Loss</li>}
          {hasCorrected && <li><i className="swatch fixed" />Unit corrected by us</li>}
          {hasGap && <li><i className="swatch gap" />{hasUnusable ? 'No usable accounts' : 'No accounts'}</li>}
        </ul>
      )}

      <div className="detail" id="year-detail" role="tabpanel" aria-labelledby={`tab-${year.fy}`}>
        <h3>{fyLabel(year.fy)}</h3>
        <p>{yearSentence(year, years)}</p>
        {f && (
          <dl>
            <div><dt>Revenue</dt><dd>{money(f.revenue)}</dd></div>
            <div><dt>{f.profit < 0 ? 'Loss' : 'Profit'}</dt><dd>{money(Math.abs(f.profit))}</dd></div>
            {kept !== null && <div><dt>{f.profit < 0 ? 'Lost' : 'Kept'} per ₹100 earned</dt><dd>₹{Math.abs(kept).toFixed(2)}</dd></div>}
            <div><dt>Source</dt><dd><Source id={f.source} show={showFiling} /></dd></div>
          </dl>
        )}
        {f?.corrected && <p className="caution">Filed as {f.corrected.revenueRaw} {f.corrected.from} of revenue and {f.corrected.profitRaw} {f.corrected.from} of profit. We read both as {f.corrected.to}.</p>}
        {f?.replaced && <p className="caution">These figures replace an earlier version, <Source id={f.replaced} show={showFiling} />.</p>}
        {f?.partYear && <p className="caution">The company started part way through this year.</p>}
      </div>
    </section>
  )
}

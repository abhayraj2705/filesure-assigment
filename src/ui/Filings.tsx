import { useEffect, useRef, useState } from 'react'
import { count, plural } from '../engine/format'
import type { CleanFiling, Story } from '../engine/types'

const FIRST = 25

const summary = (f: CleanFiling) => {
  if (f.kind === 'accounts') return `Accounts for ${f.financialYear}: revenue ${f.revenueRaw}, profit ${f.profitRaw} (${f.unitRaw})`
  if (f.name) return `${f.form}: ${f.name}`
  if (f.lender) return `${f.form}: ${f.lender}, ₹${count(f.amount!)}`
  return f.financialYear ? `${f.form} for ${f.financialYear}` : f.form
}

export function Filings({ story, target }: { story: Story; target: { id: string; at: number } | null }) {
  const [all, setAll] = useState(false)
  const box = useRef<HTMLUListElement>(null)
  const bad = new Set(story.setAside.map((s) => s.index))
  const rows = [
    ...story.filings.filter((f) => !bad.has(f.index)).map((f) => ({ index: f.index, id: f.id, text: summary(f), filed: f.filed, raw: f.raw, status: story.status.get(f.index) })),
    ...story.setAside.map((s) => ({ index: s.index, id: s.id, text: s.reason, filed: '', raw: s.raw, status: { label: 'Set aside', tone: 'unused' as const } })),
  ].sort((a, b) => a.index - b.index)
  const shown = all ? rows : rows.slice(0, FIRST)

  useEffect(() => {
    if (!target) return
    setAll(true)
    // Wait for the full list to be on the page before looking for the row.
    const t = setTimeout(() => {
      const found = [...(box.current?.querySelectorAll('details') ?? [])].filter((d) => d.dataset.id === target.id)
      found.forEach((d) => { d.open = true })
      found[0]?.querySelector('summary')?.focus({ preventScroll: true })
      found[0]?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    })
    return () => clearTimeout(t)
  }, [target])

  return (
    <section className="wrap" aria-labelledby="filings">
      <h2 id="filings">Every filing, as it was given</h2>
      <p className="lead">{plural(rows.length, 'entry', 'entries')}, unchanged and in the original order. Open one to see exactly what it says.</p>
      <ul className="filings" ref={box}>
        {shown.map((r) => (
          <li key={r.index}>
            <details data-id={r.id}>
              <summary>
                <span className="id">{r.id}</span>
                <span className="what">{r.text}</span>
                <span className="filed">{r.filed}</span>
                {r.status && <span className={`tag ${r.status.tone}`}>{r.status.label}</span>}
              </summary>
              <pre tabIndex={0}>{JSON.stringify(r.raw, null, 2)}</pre>
            </details>
          </li>
        ))}
      </ul>
      {rows.length > shown.length && <button className="button quiet more" onClick={() => setAll(true)}>Show all {count(rows.length)} entries</button>}
    </section>
  )
}

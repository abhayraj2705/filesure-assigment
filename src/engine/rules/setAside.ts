import { plural } from '../format'
import { readFy } from '../normalise'
import type { Rule } from '../types'

/** Entries we could not read at all, or accounts whose year or unit makes no sense. */
export const setAside: Rule = (w) => {
  w.active = w.active.filter((f) => {
    if (f.kind !== 'accounts' && f.kind !== 'annual-return') return true
    const reason = f.fy === null ? 'the financial year is not readable'
      : f.kind === 'accounts' && !f.unit ? `the unit "${f.unitRaw}" is not one we know`
      : null
    if (!reason) return true
    w.setAside.push({ index: f.index, id: f.id, reason, raw: f.raw })
    w.status.set(f.index, { label: 'Set aside', tone: 'unused' })
    return false
  })
  if (w.setAside.length === 0) return []
  for (const s of w.setAside) {
    const raw = s.raw as { form?: unknown; financial_year?: unknown } | null
    if (typeof raw?.form !== 'string' || raw.form.trim().toLowerCase() !== 'accounts') continue
    const fy = typeof raw.financial_year === 'string' ? readFy(raw.financial_year) : null
    if (fy !== null) w.unusable.set(fy, s.id)
  }
  const n = w.setAside.length
  return [{
    id: 'set-aside', level: 'main', title: `${plural(n, 'filing')} could not be used`,
    saw: `${w.setAside.slice(0, 3).map((s) => `${s.id}: ${s.reason}`).join('. ')}.${n > 3 ? ` And ${n - 3} more.` : ''}`,
    did: 'Left them out of the story and listed them at the end of the page, so nothing disappears silently.',
    certainty: 'Certain', filed: plural(n, 'unreadable entry', 'unreadable entries'), used: 'Left out',
    sources: w.setAside.map((s) => s.id),
  }]
}

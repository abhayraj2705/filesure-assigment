import { fyLabel, plural, yearList } from '../format'
import type { Finding, Rule } from '../types'

export const gaps: Rule = (w) => {
  const years = [...w.figures.keys()].sort((a, b) => a - b)
  if (!years.length) return []
  const found: Finding[] = []
  const last = years.at(-1)!
  const missing: number[] = []
  // A year whose accounts were set aside is not missing. That finding already covers it.
  const seen = [...years, ...w.unusable.keys()]
  for (let fy = Math.min(...seen); fy < Math.max(...seen); fy++) if (!seen.includes(fy)) missing.push(fy)
  if (missing.length) {
    const one = missing.length === 1
    found.push({
      id: 'missing-accounts', level: 'main',
      title: one ? `The ${fyLabel(missing[0]!)} accounts are missing` : `Accounts are missing for ${missing.length} years`,
      saw: `There are no accounts for ${yearList(missing)} in this file. They may not have been filed, or may only be missing here.`,
      did: 'Left a visible gap. We did not estimate the figures or draw across it.',
      certainty: 'Certain', filed: 'Nothing', used: 'Shown as a gap', sources: [],
    })
  }

  const returns = new Set(w.active.filter((f) => f.kind === 'annual-return').map((f) => f.fy))
  if (returns.size) {
    const end = w.active.reduce((d, f) => (f.date && f.date > d ? f.date : d), '')
    // A return usually follows the accounts by a month, so the last one may simply not be due yet.
    const lastNotDue = !returns.has(last) && end < `${last + 1}-11-29`
    const absent: number[] = []
    for (let fy = years[0]!; fy <= last; fy++) if (!returns.has(fy) && !(fy === last && lastNotDue)) absent.push(fy)
    if (absent.length) {
      found.push({
        id: 'missing-returns', level: 'note', title: `${plural(absent.length, 'annual return')} not in this file`,
        saw: `Annual returns, which list the shareholders, are absent for ${yearList(absent)}.${lastNotDue ? ` The ${fyLabel(last)} return is absent too, but this data stops before it would normally be due.` : ''}`,
        did: 'Noted it. Absent from this file does not prove a return was never filed.',
        certainty: 'Certain', filed: `${returns.size} present`, used: `${absent.length} absent`, sources: [],
      })
    }
  }
  return found
}

import { day, fyLabel, money } from '../format'
import type { CleanFiling, Finding, Rule } from '../types'

const change = (label: string, from: number, to: number) =>
  from === to ? `${label} is unchanged` : `${label} goes ${to > from ? 'up' : 'down'} by ${money(Math.abs(to - from))}`

/** Picks one set of accounts for each year. The newest version wins. */
export const revisions: Rule = (w) => {
  const found: Finding[] = []
  const byYear = new Map<number, CleanFiling[]>()
  for (const f of w.active) {
    if (f.kind === 'accounts') byYear.set(f.fy!, [...(byYear.get(f.fy!) ?? []), f])
  }

  for (const [fy, versions] of byYear) {
    const isRevised = (f: CleanFiling) => (/revis/i.test(f.note ?? '') ? 1 : 0)
    // Dates settle the order only when every version has one. Otherwise trust the "Revised" mark first.
    const allDated = versions.every((f) => f.date)
    const ordered = [...versions].sort((a, b) =>
      (allDated ? 0 : isRevised(a) - isRevised(b)) || (a.date ?? '').localeCompare(b.date ?? '') || isRevised(a) - isRevised(b) || a.index - b.index)
    const final = ordered.at(-1)!
    const old = ordered.at(-2)
    w.figures.set(fy, { revenue: final.revenue!, profit: final.profit!, source: final.id, replaced: old?.id })
    if (!old) continue

    for (const f of ordered.slice(0, -1)) w.status.set(f.index, { label: `Replaced by ${final.id}`, tone: 'unused' })
    w.active = w.active.filter((f) => f.kind !== 'accounts' || f.fy !== fy || f === final)
    const marked = isRevised(final) === 1
    const settled = allDated || (marked && !isRevised(old))
    found.push({
      id: `revision-${fy}`, level: 'main', title: `The ${fyLabel(fy)} accounts were filed ${versions.length === 2 ? 'twice' : `${versions.length} times`}`,
      saw: `${old.id} ${settled ? 'was followed by' : 'covers the same year as'} ${final.id}${final.date ? ` on ${day(final.date)}` : ''}${marked ? ', marked “Revised”' : ''}. ${change('Revenue', old.revenue!, final.revenue!)}; ${change('profit', old.profit!, final.profit!)}.`,
      did: settled ? `Used the ${marked ? 'revised' : 'later'} version.` : `Used ${final.id}, but an unreadable date means we cannot be sure it is the newest.`,
      certainty: !settled ? 'Unclear' : marked ? 'Certain' : 'Very likely',
      filed: money(old.revenue!), used: money(final.revenue!), sources: [old.id, final.id],
    })
  }
  return found
}

import { fyLabel, money, UNIT_VALUE } from '../format'
import type { Finding, Rule, Unit } from '../types'

const FAR = 20 // this many times away from a neighbour cannot be ordinary growth
const SLIP = 100 // lakhs and crores, the labels most easily swapped, differ by this much
const NEAR = 3 // a corrected figure must land this close to both neighbours

const ratio = (a: number, b: number) => (a > b ? a / b : b / a)

/**
 * Finds a year whose unit label must be wrong, such as crores marked as lakhs.
 * It changes a figure only when both neighbouring years agree and neither of
 * them looks wrong too. Otherwise it reports the jump and leaves the number alone.
 */
export const wrongUnit: Rule = (w) => {
  const found: Finding[] = []
  const years = [...w.figures.keys()].sort((a, b) => a - b).filter((fy) => w.figures.get(fy)!.revenue > 0)
  const original = new Map(years.map((fy) => [fy, w.figures.get(fy)!.revenue]))
  const explained = new Set<number>()
  const candidates = new Map<number, { to: Unit; a: number; b: number }>()

  years.forEach((fy, i) => {
    const before = years[i - 1]
    const after = years[i + 1]
    // Years on the far side of a gap are too distant to prove anything.
    if (before !== fy - 1 || after !== fy + 1) return
    const revenue = original.get(fy)!
    const [a, b] = [original.get(before)!, original.get(after)!]
    const isOutlier = ratio(revenue, a) > FAR && ratio(revenue, b) > FAR && revenue > a === revenue > b
    if (!isOutlier) return

    const filing = w.active.find((f) => f.kind === 'accounts' && f.fy === fy)!
    const from = filing.unit!
    const to = (Object.keys(UNIT_VALUE) as Unit[]).find((u) => {
      const v = filing.revenueRaw! * UNIT_VALUE[u]
      return ratio(UNIT_VALUE[u], UNIT_VALUE[from]) === SLIP && ratio(v, a) <= NEAR && ratio(v, b) <= NEAR
    })
    if (to) candidates.set(fy, { to, a, b })
  })

  years.forEach((fy, i) => {
    const candidate = candidates.get(fy)
    if (!candidate) return
    // Two years in a row that both look wrong: each is the other's evidence, so neither can be trusted.
    if (candidates.has(years[i - 1]!) || candidates.has(years[i + 1]!)) return

    const { to, a, b } = candidate
    const revenue = original.get(fy)!
    const figures = w.figures.get(fy)!
    const filing = w.active.find((f) => f.kind === 'accounts' && f.fy === fy)!
    const from = filing.unit!
    const fixed = Math.round(filing.revenueRaw! * UNIT_VALUE[to])
    w.figures.set(fy, {
      ...figures, revenue: fixed, profit: Math.round(filing.profitRaw! * UNIT_VALUE[to]),
      corrected: { from, to, revenueRaw: filing.revenueRaw!, profitRaw: filing.profitRaw! },
    })
    explained.add(fy)
    w.status.set(filing.index, { label: 'Unit corrected', tone: 'changed' })
    found.push({
      id: `wrong-unit-${fy}`, level: 'main', title: `The ${fyLabel(fy)} accounts name the wrong unit`,
      saw: `${filing.id} gives revenue as ${filing.revenueRaw} ${from}, or ${money(revenue)}. The year before was ${money(a)} and the year after ${money(b)}.`,
      did: `Read it as ${to}, which is close to both. This is our correction, not the company’s, so the year is marked wherever it appears.`,
      certainty: 'Very likely', filed: `${filing.revenueRaw} ${from}`, used: `${filing.revenueRaw} ${to}`, sources: [filing.id],
    })
  })

  years.forEach((fy, i) => {
    const before = years[i - 1]
    if (before === undefined || explained.has(fy) || explained.has(before)) return
    const [a, b] = [original.get(before)!, original.get(fy)!]
    if (ratio(a, b) <= FAR) return
    found.push({
      id: `jump-${fy}`, level: 'main', title: `Revenue jumps sharply in ${fyLabel(fy)}`,
      saw: `Revenue goes from ${money(a)} in ${fyLabel(before)} to ${money(b)} in ${fyLabel(fy)}, a change of more than ${FAR} times. One of the two may name the wrong unit.`,
      did: 'Left both as filed, because the other years do not settle which one is wrong.',
      certainty: 'Unclear', filed: money(b), used: 'Not changed', sources: [w.figures.get(before)!.source, w.figures.get(fy)!.source],
    })
  })
  return found
}

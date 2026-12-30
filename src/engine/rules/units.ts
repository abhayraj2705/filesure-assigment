import { list, money } from '../format'
import type { Rule } from '../types'

export const units: Rule = (w) => {
  const accounts = w.active.filter((f) => f.kind === 'accounts')
  const used = [...new Set(accounts.map((f) => f.unit!))]
  if (used.length < 2) return []
  const usual = used
    .map((u) => ({ u, n: accounts.filter((f) => f.unit === u).length }))
    .sort((a, b) => b.n - a.n)[0]!.u
  const others = accounts.filter((f) => f.unit !== usual)
  const f = others.at(-1)!
  return [{
    id: 'mixed-units', level: 'main', title: 'Amounts are in different units',
    saw: `The accounts switch between ${list(used)}. Read side by side, ${f.revenueRaw} ${f.unit} looks smaller than it is.`,
    did: 'Converted every amount to the same unit before comparing years.',
    certainty: 'Certain', filed: `${f.revenueRaw} ${f.unit}`, used: money(f.revenue!), sources: others.map((x) => x.id),
  }]
}

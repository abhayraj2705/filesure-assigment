import { day } from '../format'
import type { Finding, Rule } from '../types'

export const dates: Rule = (w) => {
  const found: Finding[] = []
  const odd = w.all.filter((f) => f.dateStyle === 'day-first')
  const unsure = w.all.filter((f) => f.dateStyle === 'ambiguous')
  const bad = w.all.filter((f) => f.dateStyle === 'unreadable')

  if (odd.length) {
    const f = odd[0]!
    found.push({
      id: 'date-format', level: 'main', title: 'Dates are written in two different ways',
      saw: `Filing ${f.id} is dated ${f.filed}, day first. Most dates here put the year first.`,
      did: `Read it as ${day(f.date!)}. ${Number(f.filed.slice(0, 2)) > 12 ? 'It cannot be month first, because there are only 12 months.' : ''}`.trim(),
      certainty: 'Certain', filed: f.filed, used: day(f.date!), sources: odd.map((x) => x.id),
    })
  }
  if (unsure.length) {
    const f = unsure[0]!
    found.push({
      id: 'date-ambiguous', level: 'main', title: 'A date could be read two ways',
      saw: `Filing ${f.id} is dated ${f.filed}. The day and month could be either way round.`,
      did: `Read it day first, as is usual in India: ${day(f.date!)}.`,
      certainty: 'Very likely', filed: f.filed, used: day(f.date!), sources: unsure.map((x) => x.id),
    })
  }
  if (bad.length) {
    for (const f of bad) w.dateUnclear.add(f.index)
    found.push({
      id: 'date-unreadable', level: 'main', title: 'A date cannot be read',
      saw: `Filing ${bad[0]!.id} is dated "${bad[0]!.filed}", which is not a real date.`,
      did: 'Kept the filing, but marked its date as unclear instead of guessing.',
      certainty: 'Certain', filed: bad[0]!.filed, used: 'Date unclear', sources: bad.map((x) => x.id),
    })
  }
  return found
}

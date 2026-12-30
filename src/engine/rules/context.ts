import { day, fyLabel, plural } from '../format'
import { fyOf } from '../normalise'
import type { Finding, Rule } from '../types'

/** Quieter points: nothing is wrong, but a careful reader would want to know. */
export const context: Rule = (w) => {
  const found: Finding[] = []

  const start = w.active.find((f) => f.kind === 'incorporation')
  if (start?.date) {
    const fy = fyOf(start.date)
    const figures = w.figures.get(fy)
    if (figures && start.date.slice(5) > '04-30') {
      figures.partYear = true
      found.push({
        id: 'part-year', level: 'note', title: 'The first year is not a full year',
        saw: `The company was registered on ${day(start.date)}, so its ${fyLabel(fy)} accounts cover only part of the year.`,
        did: 'Did not turn growth from the first year to the second into a headline.',
        certainty: 'Certain', filed: fyLabel(fy), used: 'Part year', sources: [start.id, figures.source],
      })
    }
  }

  const returns = w.active.filter((f) => f.kind === 'annual-return').sort((a, b) => a.fy! - b.fy!)
  returns.forEach((now, i) => {
    const before = returns[i - 1]
    if (!before || now.fy! - before.fy! < 2 || now.shareholders === before.shareholders) return
    found.push({
      id: `holders-${now.fy}`, level: 'note', title: 'We cannot say when the shareholders changed',
      saw: `There were ${plural(before.shareholders!, 'shareholder')} in ${fyLabel(before.fy!)} and ${now.shareholders} in ${fyLabel(now.fy!)}, with no annual return in between.`,
      did: 'Showed both counts and did not guess the year.',
      certainty: 'Certain', filed: `${before.shareholders} then ${now.shareholders}`, used: 'Year unknown', sources: [before.id, now.id],
    })
  })

  // Accounts are normally due by 30 October. For 2019-20 most companies had until 30 January 2021.
  const late = w.all.filter((f) => f.kind === 'accounts' && f.fy !== null && f.date && !/revis/i.test(f.note ?? '')
    && w.status.get(f.index)?.label !== 'Duplicate' && !(start?.date && f.fy === fyOf(start.date))
    && f.date > `${f.fy + 1}-10-30`)
  const covered = late.filter((f) => f.fy === 2019 && f.date! <= '2021-01-30')
  const others = late.filter((f) => !covered.includes(f) && !w.all.some((g) => g !== f && g.kind === 'accounts' && g.fy === f.fy && g.date && g.date < f.date!))
  if (covered[0]) {
    found.push({
      id: 'late-extended', level: 'note', title: 'The 2019-20 accounts look late, but may not be',
      saw: `They were filed on ${day(covered[0].date!)}, well after the usual 30 October.`,
      did: 'Did not call them late. Most companies were given three more months that year, which moved the last date to 30 January 2021.',
      certainty: 'Very likely', filed: day(covered[0].date!), used: 'Not counted as late', sources: [covered[0].id],
    })
  }
  if (others[0]) {
    found.push({
      id: 'late', level: 'note', title: `${plural(others.length, 'set')} of accounts filed after the usual date`,
      saw: `${others[0].id} was filed on ${day(others[0].date!)}. Accounts are normally due by 30 October.`,
      did: 'Noted it. The government sometimes extends the date, so check before calling it late.',
      certainty: 'Unclear', filed: day(others[0].date!), used: 'Worth checking', sources: others.map((f) => f.id),
    })
  }

  const dated = w.all.filter((f) => f.date && !w.dateUnclear.has(f.index))
  const jumps = dated.filter((f, i) => i > 0 && f.date! < dated[i - 1]!.date!)
  if (jumps.length) {
    found.push({
      id: 'order', level: 'note', title: 'The list is not in date order',
      saw: `${jumps[0]!.id}, filed ${day(jumps[0]!.date!)}, comes after a filing with a later date.`,
      did: 'Sorted everything by date.', certainty: 'Certain', filed: 'Out of order', used: 'Sorted', sources: jumps.map((f) => f.id),
    })
  }
  return found
}

import { count, day, fyLabel, list, money, percent, plural } from './format'
import type { Figures, StoryEvent, Year } from './types'

const withFigures = (years: Year[]) => years.filter((y): y is Year & { figures: Figures } => y.figures !== null)
const result = (profit: number) => (profit < 0 ? `lost ${money(-profit)}` : profit === 0 ? 'broke even' : `made ${money(profit)} profit`)
const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
const word = (n: number) => NUMBERS[n] ?? count(n)

/** Out of every ₹100 the company earned, how much was left. */
export const keptPer100 = (f: Figures) => (f.revenue > 0 ? (f.profit / f.revenue) * 100 : null)

export function headline(years: Year[], company: string): string {
  const known = withFigures(years)
  const first = known[0]
  const last = known.at(-1)
  if (!first || !last) return `${company} has filings on record, but no ${years.some((y) => y.unusable) ? 'usable ' : ''}accounts to show revenue or profit.`
  if (first === last) return `In ${fyLabel(first.fy)}, revenue was ${money(first.figures.revenue)} and the company ${result(first.figures.profit)}.`

  const { revenue: a } = first.figures
  const { revenue: b } = last.figures
  const verb = b > a ? 'grew' : b < a ? 'fell' : 'stayed level'
  const losses = known.filter((y) => y.figures.profit < 0).length
  const holes = years.filter((y) => !y.figures && y.fy > first.fy && y.fy < last.fy)
  const gaps = holes.length
  const extras = [
    losses ? `${word(losses)} loss-making ${losses === 1 ? 'year' : 'years'}` : '',
    gaps ? `${word(gaps)} ${gaps === 1 ? 'year' : 'years'} with no ${holes.some((y) => y.unusable) ? 'usable ' : ''}accounts` : '',
  ].filter(Boolean)
  const move = a === b ? `Revenue stayed at ${money(a)}` : `Revenue ${verb} from ${money(a)} to ${money(b)}`
  return `${move} between ${fyLabel(first.fy)} and ${fyLabel(last.fy)}${extras.length ? `, with ${list(extras)} along the way` : ''}.`
}

export function chapters(years: Year[]): string[] {
  const out: string[] = []
  const known = withFigures(years)
  const start = years.flatMap((y) => y.events).find((e) => e.filing.kind === 'incorporation')?.filing
  if (start?.date) {
    const people = start.directors!
    const who = people.length > 3 ? `${people.length} directors` : list(people)
    out.push(`It began on ${day(start.date)} with ${money(start.capital!)} of capital${who ? ` and ${who} on the board` : ''}.`)
  }
  // The setback is the last year that turned a profit into a loss.
  const isTurn = (y: Year & { figures: Figures }, i: number) => i > 0 && y.figures.profit < 0 && known[i - 1]!.figures.profit >= 0
  const turn = known.findLastIndex(isTurn)
  const only = known.filter(isTurn).length === 1
  if (turn > 0) {
    const [prev, bad] = [known[turn - 1]!, known[turn]!]
    const change = bad.figures.revenue / prev.figures.revenue - 1
    out.push(`${fyLabel(bad.fy)} was the ${only ? '' : 'latest '}setback. ${bad.fy - prev.fy === 1 && prev.figures.revenue > 0 ? `Revenue ${change < 0 ? 'fell' : 'rose'} ${percent(change)} ${change < 0 ? 'and' : 'but'} the` : 'The'} company lost ${money(-bad.figures.profit)}.`)
  }
  const last = known.at(-1)
  if (last && known.length > 1) {
    const kept = keptPer100(last.figures)
    if (last.figures.profit > 0 && kept !== null) {
      const since = known.slice(known.findLastIndex((y) => y.figures.profit < 0) + 1)
      const lead = since.length > 1 ? 'Every set of accounts since then shows a profit. ' : ''
      out.push(`${turn > 0 ? lead : ''}In ${fyLabel(last.fy)} it kept ₹${kept.toFixed(2)} of every ₹100 it earned.`)
    } else {
      out.push(`In ${fyLabel(last.fy)}, the latest year, it ${result(last.figures.profit)}.`)
    }
  }
  return out
}

export function yearSentence(year: Year, years: Year[]): string {
  const f = year.figures
  if (!f && year.unusable) return 'The accounts for this year are in the file but could not be used, so we cannot say how the business did.'
  if (!f) return 'There are no accounts for this year in the file, so we cannot say how the business did.'
  const before = withFigures(years).filter((y) => y.fy < year.fy).at(-1)
  if (!before) return `The first accounts show revenue of ${money(f.revenue)}. The company ${result(f.profit)}.`

  const p = before.figures
  let revenue = `Revenue was ${money(f.revenue)}`
  const comparedWith = year.fy - before.fy > 1 ? ` compared with ${fyLabel(before.fy)}, the last accounts before this` : ''
  if (p.revenue > 0) {
    const r = f.revenue / p.revenue - 1
    if (Math.abs(r) < 0.005) revenue = `Revenue held at ${money(f.revenue)}`
    else if (r > 1.5) revenue = `Revenue rose to ${money(f.revenue)}, from ${money(p.revenue)}`
    else revenue = `Revenue ${r > 0 ? 'rose' : 'fell'} ${percent(r)} to ${money(f.revenue)}`
  }
  let profit = `the company ${result(f.profit)}`
  if (f.profit < 0 && p.profit >= 0) profit = `profit turned into a loss of ${money(-f.profit)}`
  else if (f.profit > 0 && p.profit < 0) profit = `the company moved from a loss to a profit of ${money(f.profit)}`
  return `${revenue}${comparedWith}, and ${profit}.`
}

export function eventSentence({ filing: f, dateUnclear }: StoryEvent): string {
  switch (f.kind) {
    case 'incorporation':
      return `Company registered with ${money(f.capital!)} of capital${f.directors!.length ? `. Directors: ${list(f.directors!)}` : ''}.`
    case 'shares':
      return `Raised ${money(f.raised!)} by issuing ${count(f.shares!)} new shares${f.shares! > 0 ? `, at ₹${count(f.raised! / f.shares!)} each` : ''}.`
    case 'loan': return `Loan of ${money(f.amount!)} from ${f.lender} registered.`
    case 'loan-repaid': return `Loan of ${money(f.amount!)} from ${f.lender} repaid.${dateUnclear && f.date ? ` The filing says ${day(f.date)}, which is before the loan existed.` : ''}`
    case 'director-left': return `${f.name} left the board.`
    case 'director-joined': return `${f.name} joined the board.`
    case 'annual-return': return `${plural(f.shareholders!, 'shareholder')} listed in the annual return.`
    case 'accounts': return `Accounts filed${/revis/i.test(f.note ?? '') ? ', as a revised version' : ''}.`
    default: return `${f.form} filed.`
  }
}

import { UNIT_VALUE } from './format'
import type { CleanFiling, ParsedFiling, Unit } from './types'

const UNITS: Record<string, Unit> = {
  rupee: 'rupees', rupees: 'rupees', inr: 'rupees', thousand: 'thousands', thousands: 'thousands',
  lakh: 'lakhs', lakhs: 'lakhs', lac: 'lakhs', lacs: 'lakhs', crore: 'crores', crores: 'crores',
}

export function readDate(raw: string): Pick<CleanFiling, 'date' | 'dateStyle'> {
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim())
  const indian = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(raw.trim())
  const parts = iso ? [iso[1], iso[2], iso[3]] : indian ? [indian[3], indian[2], indian[1]] : null
  if (!parts) return { date: null, dateStyle: 'unreadable' }
  const [y, m, d] = parts.map(Number) as [number, number, number]
  const check = new Date(Date.UTC(y, m - 1, d))
  // Reject dates such as 31 February, which Date would silently roll forward.
  if (check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) return { date: null, dateStyle: 'unreadable' }
  const date = check.toISOString().slice(0, 10)
  if (iso) return { date, dateStyle: 'iso' }
  return { date, dateStyle: d <= 12 && d !== m ? 'ambiguous' : 'day-first' }
}

/** "2018-19" becomes 2018. Anything that is not two back-to-back years is null. */
export function readFy(raw: string | null): number | null {
  const m = /^(\d{4})-(\d{2}|\d{4})$/.exec(raw?.trim() ?? '')
  if (!m) return null
  const start = Number(m[1])
  return (start + 1) % 100 === Number(m[2]) % 100 ? start : null
}

/** Indian financial years run April to March. */
export const fyOf = (date: string) => Number(date.slice(0, 4)) - (Number(date.slice(5, 7)) < 4 ? 1 : 0)

export function normalise(filing: ParsedFiling): CleanFiling {
  const { unit: unitRaw, revenue: revenueRaw, profit: profitRaw, ...rest } = filing
  const { date, dateStyle } = readDate(filing.filed)
  const unit = unitRaw ? UNITS[unitRaw.trim().toLowerCase()] ?? null : null
  const inRupees = (v?: number) => (unit && v !== undefined ? Math.round(v * UNIT_VALUE[unit]) : undefined)
  const yearly = filing.kind === 'accounts' || filing.kind === 'annual-return'
  return {
    ...rest, date, dateStyle, unit, unitRaw, revenueRaw, profitRaw,
    fy: yearly ? readFy(filing.financialYear) : date ? fyOf(date) : null,
    revenue: inRupees(revenueRaw),
    profit: inRupees(profitRaw),
  }
}

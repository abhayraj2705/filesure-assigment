import type { Unit } from './types'

export const UNIT_VALUE: Record<Unit, number> = { rupees: 1, thousands: 1e3, lakhs: 1e5, crores: 1e7 }

const group = (n: number, digits = 0) =>
  n.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: digits })

/** ₹18.4 lakh, ₹11.25 crore. Uses a true minus sign. */
export function money(rupees: number): string {
  const n = Math.abs(rupees)
  const sign = rupees < 0 ? '−' : ''
  if (n >= 1e7) return `${sign}₹${group(n / 1e7, 2)} crore`
  if (n >= 1e5) return `${sign}₹${group(n / 1e5, 1)} lakh`
  return `${sign}₹${group(n)}`
}

export const count = (n: number) => group(n)
export const fyLabel = (fy: number) => `${fy}-${String((fy + 1) % 100).padStart(2, '0')}`
export const percent = (r: number) => `${Math.abs(r * 100).toFixed(Math.abs(r) < 0.1 ? 1 : 0)}%`

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export function day(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  return `${d} ${MONTHS[m! - 1]} ${y}`
}
export const month = (iso: string) => day(iso).replace(/^\d+ /, '')

export function list(items: string[]): string {
  if (items.length <= 1) return items[0] ?? ''
  return `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`
}

/** Long lists of years are shortened so a sentence stays a sentence. */
export function yearList(years: number[], max = 5): string {
  if (years.length <= max) return list(years.map(fyLabel))
  return `${years.slice(0, max).map(fyLabel).join(', ')} and ${years.length - max} more`
}

export const plural = (n: number, one: string, many = `${one}s`) => `${count(n)} ${n === 1 ? one : many}`

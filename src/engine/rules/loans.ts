import { day, month, money } from '../format'
import type { CleanFiling, Finding, Rule } from '../types'

const sameLoan = (a: CleanFiling, b: CleanFiling) =>
  a.amount === b.amount && a.lender?.toLowerCase() === b.lender?.toLowerCase()

export const loans: Rule = (w) => {
  const found: Finding[] = []
  const matched = new Set<number>()
  for (const repaid of w.active.filter((f) => f.kind === 'loan-repaid')) {
    const options = w.active.filter((f) => f.kind === 'loan' && sameLoan(f, repaid) && !matched.has(f.index))
    // Prefer a loan that was already open when the repayment is dated.
    const loan = options.findLast((f) => f.date && repaid.date && f.date <= repaid.date) ?? options[0]
    if (loan) matched.add(loan.index)
    if (!loan) {
      found.push({
        id: `loan-unknown-${repaid.index}`, level: 'main', title: 'A loan is repaid that was never registered here',
        saw: `${repaid.id} records ${money(repaid.amount!)} repaid to ${repaid.lender}, but no matching loan is in the file.`,
        did: 'Showed the repayment and left the start of the loan blank.',
        certainty: 'Unclear', filed: 'Repayment only', used: 'Shown as filed', sources: [repaid.id],
      })
      continue
    }
    if (!loan.date || !repaid.date || repaid.date >= loan.date) continue

    // Where the entry sits in the file can hint at the real date, but never prove it.
    const before = w.all.slice(0, w.all.indexOf(repaid)).findLast((f) => f.date)
    const after = w.all.slice(w.all.indexOf(repaid) + 1).find((f) => f.date)
    const hint = before?.date && after?.date && before.date > loan.date && after.date > before.date
      ? ` It sits between filings from ${month(before.date)} and ${month(after.date)}, which hints at a later date but does not prove one.` : ''
    w.dateUnclear.add(repaid.index)
    w.status.set(repaid.index, { label: 'Date unclear', tone: 'changed' })
    found.push({
      id: `loan-order-${repaid.id}`, level: 'main', title: 'A loan is repaid before it exists',
      saw: `The ${money(loan.amount!)} loan from ${loan.lender} is registered on ${day(loan.date)}, but its repayment is dated ${day(repaid.date)}.`,
      did: `Kept the repayment beside the loan and marked its date as unclear.${hint}`,
      certainty: 'Unclear', filed: day(repaid.date), used: 'Date unclear', sources: [loan.id, repaid.id],
    })
  }
  return found
}

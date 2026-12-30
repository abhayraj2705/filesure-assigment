import type { CleanFiling, Finding, Rule } from '../types'

/** Everything the filing says, with the date in one common form. */
const contents = (f: CleanFiling) => {
  const raw = { ...(f.raw as Record<string, unknown>), filed: f.date ?? f.filed }
  return JSON.stringify(Object.entries(raw).sort(([a], [b]) => a.localeCompare(b)))
}

export const duplicates: Rule = (w) => {
  const first = new Map<string, CleanFiling>()
  const same: CleanFiling[] = []
  const clash: CleanFiling[] = []

  w.active = w.active.filter((f) => {
    const earlier = first.get(f.id)
    if (!earlier) { first.set(f.id, f); return true }
    const identical = contents(earlier) === contents(f)
    ;(identical ? same : clash).push(f)
    w.status.set(f.index, { label: identical ? 'Duplicate' : 'Same number, not used', tone: 'unused' })
    return false
  })

  const found: Finding[] = []
  if (same.length) {
    const ids = [...new Set(same.map((f) => f.id))]
    found.push({
      id: 'duplicate', level: 'main', title: ids.length === 1 ? 'One filing appears twice' : `${ids.length} filings are repeated`,
      saw: `${ids.length === 1 ? `Filing ${ids[0]} is` : `Filings ${ids.slice(0, 3).join(', ')}${ids.length > 3 ? ' and others are' : ' are'}`} in the list more than once, with the same contents.`,
      did: 'Counted it once.', certainty: 'Certain',
      filed: `${same.length + ids.length} entries`, used: `${ids.length} counted`, sources: ids,
    })
  }
  if (clash.length) {
    found.push({
      id: 'id-clash', level: 'main', title: 'Two different filings share a number',
      saw: `Filing number ${clash[0]!.id} is used more than once, with different contents.`,
      did: 'Used the first one and kept the other in the list of filings for you to check.',
      certainty: 'Unclear', filed: 'Same number, two versions', used: 'First version', sources: [...new Set(clash.map((f) => f.id))],
    })
  }
  return found
}

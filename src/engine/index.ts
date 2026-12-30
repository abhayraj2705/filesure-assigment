import { chapters, headline } from './narrate'
import { normalise } from './normalise'
import { parse } from './parse'
import { RULES } from './rules'
import type { CleanFiling, Story, StoryEvent, Workspace, Year } from './types'

export type StoryResult = { ok: true; story: Story } | { ok: false; title: string; help: string }

function buildYears(w: Workspace): { years: Year[]; undated: StoryEvent[] } {
  const byFy = new Map<number, Year>()
  const at = (fy: number) => {
    if (!byFy.has(fy)) byFy.set(fy, { fy, figures: w.figures.get(fy) ?? null, unusable: w.figures.has(fy) ? null : w.unusable.get(fy) ?? null, events: [] })
    return byFy.get(fy)!
  }
  const accountYears = [...w.figures.keys(), ...w.unusable.keys()]
  for (const fy of accountYears) at(fy)

  const undated: StoryEvent[] = []
  for (const f of w.active) {
    if (w.dateUnclear.has(f.index) && f.kind !== 'accounts' && f.kind !== 'annual-return') undated.push({ filing: f, dateUnclear: true })
    else if (f.fy !== null) at(f.fy).events.push({ filing: f, dateUnclear: w.dateUnclear.has(f.index) })
  }

  // A repayment with an impossible date still belongs next to its loan.
  const loose = undated.filter((e) => {
    if (e.filing.kind !== 'loan-repaid') return true
    for (const y of byFy.values()) {
      const i = y.events.findIndex((x) => x.filing.kind === 'loan' && x.filing.amount === e.filing.amount && x.filing.lender?.toLowerCase() === e.filing.lender?.toLowerCase())
      if (i >= 0) { y.events.splice(i + 1, 0, e); return false }
    }
    return true
  })

  // Fill the holes between known years so a missing year is seen, not skipped.
  for (let fy = Math.min(...accountYears); fy < Math.max(...accountYears); fy++) at(fy)
  return { years: [...byFy.values()].sort((a, b) => a.fy - b.fy), undated: loose }
}

function boardOf(filings: CleanFiling[]): string[] {
  const board = new Set<string>()
  for (const f of filings) {
    if (f.kind === 'incorporation') f.directors!.forEach((d) => board.add(d))
    if (f.kind === 'director-joined') board.add(f.name!)
    if (f.kind === 'director-left') board.delete(f.name!)
  }
  return [...board]
}

/** The whole journey: text in, story out. No page code and no network. */
export function tellStory(input: string): StoryResult {
  const parsed = parse(input)
  if (!parsed.ok) return parsed

  const all = parsed.filings.map(normalise)
  const w: Workspace = {
    all,
    active: [...all].sort((a, b) => (a.date ?? '9999').localeCompare(b.date ?? '9999') || a.index - b.index),
    figures: new Map(), unusable: new Map(), dateUnclear: new Set(), status: new Map(), setAside: [...parsed.setAside],
  }
  // Least certain first: those are the ones that need the reader's own judgement.
  const doubt = { Unclear: 0, 'Very likely': 1, Certain: 2 }
  const findings = RULES.flatMap((rule) => rule(w)).sort((a, b) => doubt[a.certainty] - doubt[b.certainty])
  const { years, undated } = buildYears(w)

  return {
    ok: true,
    story: {
      company: parsed.company, note: parsed.note,
      headline: headline(years, parsed.company), chapters: chapters(years),
      years, undated, board: boardOf(w.active), findings,
      filings: all, setAside: w.setAside, status: w.status,
    },
  }
}

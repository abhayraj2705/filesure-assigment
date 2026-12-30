export type Unit = 'rupees' | 'thousands' | 'lakhs' | 'crores'

export type Kind =
  | 'incorporation' | 'accounts' | 'annual-return' | 'shares'
  | 'loan' | 'loan-repaid' | 'director-left' | 'director-joined' | 'other'

/** One filing after its shape has been checked. `raw` is never changed. */
export interface ParsedFiling {
  index: number
  id: string
  form: string
  kind: Kind
  filed: string
  financialYear: string | null
  unit?: string
  revenue?: number
  profit?: number
  directors?: string[]
  capital?: number
  shareholders?: number
  shares?: number
  raised?: number
  lender?: string
  amount?: number
  name?: string
  note?: string
  raw: unknown
}

export interface SetAside { index: number; id: string; reason: string; raw: unknown }

export type ParseResult =
  | { ok: false; title: string; help: string }
  | { ok: true; company: string; note: string | null; filings: ParsedFiling[]; setAside: SetAside[] }

/** A filing with its date, year and money in one common form. Money is in rupees. */
export interface CleanFiling extends Omit<ParsedFiling, 'unit' | 'revenue' | 'profit'> {
  date: string | null
  dateStyle: 'iso' | 'day-first' | 'ambiguous' | 'unreadable'
  /** First calendar year of the financial year: 2018 means 2018-19. */
  fy: number | null
  unit: Unit | null
  unitRaw?: string
  revenueRaw?: number
  profitRaw?: number
  revenue?: number
  profit?: number
}

export interface Finding {
  id: string
  level: 'main' | 'note'
  title: string
  saw: string
  did: string
  certainty: 'Certain' | 'Very likely' | 'Unclear'
  /** Short before and after, for the reader who only skims. */
  filed: string
  used: string
  sources: string[]
}

export interface Figures {
  revenue: number
  profit: number
  source: string
  corrected?: { from: Unit; to: Unit; revenueRaw: number; profitRaw: number }
  replaced?: string
  partYear?: boolean
}

export interface StoryEvent { filing: CleanFiling; dateUnclear: boolean }

export interface Year {
  fy: number
  figures: Figures | null
  /** The filing whose accounts for this year were set aside, when there are no others. */
  unusable: string | null
  events: StoryEvent[]
}

export type Status = { label: string; tone: 'used' | 'changed' | 'unused' }

/** Shared working state. Each rule reads it, may update it, and returns what it found. */
export interface Workspace {
  /** Every readable filing, in the order of the file. */
  all: CleanFiling[]
  /** Filings still counted, in date order. */
  active: CleanFiling[]
  figures: Map<number, Figures>
  /** Years whose accounts are in the file but were set aside, with the filing ID. */
  unusable: Map<number, string>
  dateUnclear: Set<number>
  status: Map<number, Status>
  setAside: SetAside[]
}

export type Rule = (w: Workspace) => Finding[]

export interface Story {
  company: string
  note: string | null
  headline: string
  chapters: string[]
  years: Year[]
  undated: StoryEvent[]
  board: string[]
  findings: Finding[]
  filings: CleanFiling[]
  setAside: SetAside[]
  status: Map<number, Status>
}

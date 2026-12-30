import { z } from 'zod'
import type { Kind, ParsedFiling, ParseResult, SetAside } from './types'

const number = z.union([
  z.number(),
  z.string().regex(/^\s*-?[\d,]+(\.\d+)?\s*$/).transform((s) => Number(s.replace(/,/g, ''))),
])
const text = z.string().trim().min(1)

const base = z.looseObject({
  id: z.union([text, z.number().transform(String)]),
  form: text,
  filed: text,
  financial_year: z.string().nullish(),
  note: z.string().nullish(),
})

/** What each kind of form must contain before we use it. */
const FORMS: Record<string, [Kind, z.ZodType<Record<string, unknown>>]> = {
  incorporation: ['incorporation', z.looseObject({ directors: z.array(text), capital_inr: number })],
  accounts: ['accounts', z.looseObject({ financial_year: text, unit: text, revenue: number, profit: number })],
  'annual return': ['annual-return', z.looseObject({ financial_year: text, shareholders: number })],
  'share allotment': ['shares', z.looseObject({ shares: number, raised_inr: number })],
  'loan registered': ['loan', z.looseObject({ lender: text, amount_inr: number })],
  'loan repaid': ['loan-repaid', z.looseObject({ lender: text, amount_inr: number })],
  'director left': ['director-left', z.looseObject({ name: text })],
  'director joined': ['director-joined', z.looseObject({ name: text })],
}

const fail = (title: string, help: string): ParseResult => ({ ok: false, title, help })

const reasonFrom = (error: z.ZodError) => {
  const field = String(error.issues[0]?.path[0] ?? '')
  return field ? `"${field}" is missing or not readable` : 'This entry is not a filing'
}

export function parse(input: string): ParseResult {
  if (!input.trim()) {
    return fail('This file is empty', 'Choose a JSON file that has a company name and a list of filings.')
  }

  let data: unknown
  try {
    data = JSON.parse(input)
  } catch {
    return fail(
      'This file is not valid JSON',
      'It may be cut off part way, or be a different type of file. Download it again, or check for a missing bracket or comma.',
    )
  }

  const file = z.looseObject({ filings: z.array(z.unknown()) }).safeParse(data)
  if (!file.success) {
    return fail('No list of filings found', 'The file is valid JSON, but it needs a "filings" list. The sample file shows the expected layout.')
  }

  const name = z.string().trim().min(1).safeParse(file.data.company)
  const company = name.success ? name.data : 'Unnamed company'
  const note = typeof file.data.note === 'string' ? file.data.note : null
  if (file.data.filings.length === 0) {
    return fail(`No filings for ${company} yet`, 'The list is there, but it has nothing in it. Try a file with at least one filing.')
  }

  const filings: ParsedFiling[] = []
  const setAside: SetAside[] = []

  file.data.filings.forEach((raw, index) => {
    const common = base.safeParse(raw)
    if (!common.success) {
      const id = (raw as { id?: unknown } | null)?.id
      setAside.push({ index, id: typeof id === 'string' ? id : `Entry ${index + 1}`, reason: reasonFrom(common.error), raw })
      return
    }
    const { id, form, filed, financial_year, note } = common.data
    const known = FORMS[form.toLowerCase()]
    const body = known?.[1].safeParse(raw)
    if (body && !body.success) {
      setAside.push({ index, id, reason: reasonFrom(body.error), raw })
      return
    }
    const d = body?.data ?? {}
    filings.push({
      index, id, form, filed, raw,
      kind: known?.[0] ?? 'other',
      financialYear: financial_year ?? null,
      note: note ?? undefined,
      unit: d.unit as string | undefined,
      revenue: d.revenue as number | undefined,
      profit: d.profit as number | undefined,
      directors: d.directors as string[] | undefined,
      capital: d.capital_inr as number | undefined,
      shareholders: d.shareholders as number | undefined,
      shares: d.shares as number | undefined,
      raised: d.raised_inr as number | undefined,
      lender: d.lender as string | undefined,
      amount: d.amount_inr as number | undefined,
      name: d.name as string | undefined,
    })
  })

  if (filings.length === 0) {
    return fail('None of the filings could be read', `All ${setAside.length} entries are missing something we need. First one: ${setAside[0]!.reason}.`)
  }
  return { ok: true, company, note, filings, setAside }
}

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { tellStory } from '../src/engine'
import { yearSentence } from '../src/engine/narrate'
import { readDate, readFy } from '../src/engine/normalise'
import type { Story } from '../src/engine/types'

const file = readFileSync(new URL('../src/data/filings.json', import.meta.url), 'utf8')
const story = (input: unknown): Story => {
  const r = tellStory(typeof input === 'string' ? input : JSON.stringify(input))
  if (!r.ok) throw new Error(r.title)
  return r.story
}
const accounts = (id: string, fy: string, revenue: number, profit: number, unit = 'lakhs', extra = {}) =>
  ({ id, form: 'Accounts', filed: `${Number(fy.slice(0, 4)) + 1}-10-20`, financial_year: fy, unit, revenue, profit, ...extra })
const company = (filings: unknown[]) => ({ company: 'Test Co', filings })

describe('the real file', () => {
  const s = story(file)
  it('gives the yearly figures worked out by hand in the plan', () => {
    expect(s.years.map((y) => [y.fy, y.figures && y.figures.revenue / 1e5, y.figures && y.figures.profit / 1e5])).toEqual([
      [2016, 18.4, -3.1], [2017, 96.4, 4.1], [2018, 214.7, 18.2], [2019, 198.3, -22.6], [2020, null, null],
      [2021, 412.9, 29.8], [2022, 638, 54], [2023, 891, 77], [2024, 1124.6, 102.3],
    ])
  })
  it('finds all seven main problems and nothing else at that level', () => {
    expect(s.findings.filter((f) => f.level === 'main').map((f) => f.id).sort()).toEqual([
      'date-format', 'duplicate', 'loan-order-S1190', 'missing-accounts', 'mixed-units', 'revision-2021', 'wrong-unit-2023',
    ])
  })
  it('finds the quieter points', () => {
    expect(s.findings.filter((f) => f.level === 'note').map((f) => f.id).sort()).toEqual([
      'holders-2022', 'late-extended', 'missing-returns', 'order', 'part-year',
    ])
  })
  it('treats the last annual return as possibly not due', () => {
    const f = s.findings.find((x) => x.id === 'missing-returns')!
    expect(f.title).toBe('5 annual returns not in this file')
    expect(f.saw).toContain('2024-25 return is absent too')
  })
  it('keeps the repayment beside its loan with an unclear date', () => {
    const events = s.years.find((y) => y.fy === 2019)!.events
    const i = events.findIndex((e) => e.filing.kind === 'loan')
    expect(events[i + 1]).toMatchObject({ dateUnclear: true, filing: { id: 'S1190' } })
  })
  it('knows the current board', () => expect(s.board).toEqual(['Meera Joshi', 'Farah Khan']))
  it('never claims a cause', () => {
    const text = [s.headline, ...s.chapters, ...s.years.map((y) => yearSentence(y, s.years))].join(' ')
    expect(text).not.toMatch(/covid|pandemic|because|due to/i)
  })
  it('keeps every original entry', () => expect(s.filings.map((f) => f.raw)).toEqual(JSON.parse(file).filings))
})

describe('rules work on other companies', () => {
  it('does not flag fast but real growth', () => {
    const s = story(company([accounts('A', '2016-17', 18.4, 1), accounts('B', '2017-18', 96.4, 4), accounts('C', '2018-19', 400, 9)]))
    expect(s.findings).toEqual([])
  })
  it('corrects lakhs marked as crores', () => {
    const s = story(company([accounts('A', '2016-17', 100, 5), accounts('B', '2017-18', 130, 6, 'crores'), accounts('C', '2018-19', 160, 9)]))
    expect(s.years[1]!.figures).toMatchObject({ revenue: 13_000_000, profit: 600_000 })
  })
  it('changes nothing when neighbouring years all look wrong', () => {
    const s = story(company([accounts('A', '2016-17', 100, 5), accounts('B', '2017-18', 1.2, 0.1), accounts('C', '2018-19', 130, 6), accounts('D', '2019-20', 1.5, 0.1), accounts('E', '2020-21', 160, 9)]))
    expect(s.years.map((y) => y.figures!.revenue / 1e5)).toEqual([100, 1.2, 130, 1.5, 160])
    expect(s.findings.filter((f) => f.level === 'main').map((f) => f.id)).toEqual(['jump-2017', 'jump-2018', 'jump-2019', 'jump-2020'])
  })
  it('does not use a year across a gap as proof', () => {
    const s = story(company([accounts('A', '2015-16', 100, 5), accounts('B', '2018-19', 1.4, 0.1), accounts('C', '2019-20', 160, 9)]))
    expect(s.years.find((y) => y.fy === 2018)!.figures!.revenue).toBe(140_000)
    expect(s.findings.find((f) => f.id === 'jump-2018')!.saw).toContain('₹1 crore in 2015-16 to ₹1.4 lakh in 2018-19')
  })
  it('does not say a corrected figure lies between its neighbours when it may not', () => {
    const s = story(company([accounts('A', '2016-17', 100, 5), accounts('B', '2017-18', 2.5, 0.1), accounts('C', '2018-19', 160, 9)]))
    expect(s.years[1]!.figures!.revenue).toBe(25_000_000)
    expect(s.findings.find((f) => f.id === 'wrong-unit-2017')!.did).toContain('close to both')
  })
  it('corrects only a factor of 100, and reports anything else', () => {
    const s = story(company([accounts('A', '2016-17', 100, 5), accounts('B', '2017-18', 130, 6, 'rupees'), accounts('C', '2018-19', 160, 9)]))
    expect(s.years[1]!.figures!.revenue).toBe(130)
    expect(s.findings.map((f) => f.id)).toEqual(expect.arrayContaining(['jump-2017', 'jump-2018']))
  })
  it('reports but does not change a jump in the last year', () => {
    const s = story(company([accounts('A', '2016-17', 100, 5), accounts('B', '2017-18', 1.3, 0.1)]))
    expect(s.findings[0]!.id).toBe('jump-2017')
    expect(s.years[1]!.figures!.revenue).toBe(130_000)
  })
  it('accepts a loan repaid in the right order', () => {
    const loan = { lender: 'X Bank', amount_inr: 500000 }
    const s = story(company([{ id: '1', form: 'Loan registered', filed: '2018-01-01', ...loan }, { id: '2', form: 'Loan repaid', filed: '2019-01-01', ...loan }]))
    expect(s.findings).toEqual([])
  })
  it('flags one number used for two different filings', () => {
    const s = story(company([accounts('A', '2016-17', 100, 5), accounts('A', '2017-18', 130, 6)]))
    expect(s.findings.map((f) => f.id)).toEqual(['id-clash'])
  })
  it('uses the revised accounts even when their date cannot be read', () => {
    const s = story(company([accounts('B', '2016-17', 90, 4, 'lakhs', { note: 'Revised', filed: 'soon' }), accounts('A', '2016-17', 100, 5)]))
    expect(s.years[0]!.figures).toMatchObject({ source: 'B', replaced: 'A' })
    expect(s.findings.find((f) => f.id === 'revision-2016')).toMatchObject({ did: 'Used the revised version.', certainty: 'Certain' })
  })
  it('admits when it cannot tell which version is newest', () => {
    const s = story(company([accounts('A', '2016-17', 100, 5), accounts('B', '2016-17', 90, 4, 'lakhs', { filed: 'soon' })]))
    expect(s.findings.find((f) => f.id === 'revision-2016')!.certainty).toBe('Unclear')
  })
  it('sets aside bad entries and keeps the good ones', () => {
    const s = story(company([accounts('A', '2016-17', 100, 5), null, { id: 'B' }, accounts('C', '2017-18', 110, 6, 'dollars'), accounts('D', '2018-20', 120, 6)]))
    expect(s.years.map((y) => [y.fy, y.figures !== null, y.unusable])).toEqual([[2016, true, null], [2017, false, 'C']])
    expect(s.setAside.length).toBe(4)
  })
  it('does not call accounts missing when they are only unusable', () => {
    const noProfit = { id: 'C', form: 'Accounts', filed: '2019-10-20', financial_year: '2018-19', unit: 'lakhs', revenue: 4 }
    const s = story(company([accounts('A', '2016-17', 100, 5), accounts('B', '2017-18', 110, 6, 'dollars'), noProfit, accounts('D', '2019-20', 120, 6)]))
    expect(s.findings.map((f) => f.id)).toEqual(['set-aside'])
    expect(s.years.map((y) => y.unusable)).toEqual([null, 'B', 'C', null])
    expect(yearSentence(s.years[1]!, s.years)).toContain('in the file but could not be used')
    expect(s.headline).toContain('two years with no usable accounts')
  })
  it('still reports a missing year next to an unusable one', () => {
    const s = story(company([accounts('A', '2016-17', 100, 5), accounts('B', '2018-19', 110, 6, 'dollars')]))
    expect(s.findings.find((f) => f.id === 'missing-accounts')!.title).toBe('The 2017-18 accounts are missing')
  })
  it('tells a story with no accounts at all', () => {
    const s = story(company([{ id: '1', form: 'Director joined', filed: 'soon', name: 'A' }]))
    expect(s.years).toEqual([])
    expect(s.undated.length).toBe(1)
    expect(s.headline).toContain('no accounts')
  })
})

describe('bad input gets a clear message', () => {
  it.each([
    ['', 'This file is empty'], ['  \n', 'This file is empty'], ['{"company": "A", "fil', 'This file is not valid JSON'],
    ['null', 'No list of filings found'], ['[]', 'No list of filings found'], ['{"filings": {}}', 'No list of filings found'],
    ['{"company":"A Ltd","filings":[]}', 'No filings for A Ltd yet'], ['{"filings":[1,null]}', 'None of the filings could be read'],
  ])('%j', (input, title) => expect(tellStory(input)).toMatchObject({ ok: false, title }))
})

describe('dates and years', () => {
  it('reads day-first dates', () => expect(readDate('29/10/2019')).toEqual({ date: '2019-10-29', dateStyle: 'day-first' }))
  it('admits when a date is ambiguous', () => expect(readDate('05/06/2020')).toEqual({ date: '2020-06-05', dateStyle: 'ambiguous' }))
  it('rejects impossible dates', () => expect(readDate('2021-02-31').date).toBeNull())
  it('handles the turn of a century', () => { expect(readFy('1999-00')).toBe(1999); expect(readFy('2018-20')).toBeNull() })
})

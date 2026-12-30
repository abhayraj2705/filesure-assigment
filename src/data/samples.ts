import original from './filings.json?raw'

const make = (company: string, filings: unknown[]) => JSON.stringify({ note: 'This company and every figure are made up.', company, filings }, null, 1)
const fy = (y: number) => `${y}-${String((y + 1) % 100).padStart(2, '0')}`

const clean = () => make('Neelgiri Tea Rooms Private Limited', [
  { id: 'C1', form: 'Incorporation', filed: '2019-04-08', financial_year: null, directors: ['Asha Nair'], capital_inr: 500000 },
  ...[[2019, 42, 2.1], [2020, 35.5, -1.8], [2021, 58, 4.4], [2022, 71.2, 6]].flatMap(([y, revenue, profit], i) => [
    { id: `C${i * 2 + 2}`, form: 'Accounts', filed: `${y! + 1}-10-12`, financial_year: fy(y!), unit: 'lakhs', revenue, profit },
    { id: `C${i * 2 + 3}`, form: 'Annual return', filed: `${y! + 1}-11-15`, financial_year: fy(y!), shareholders: 2 },
  ]),
])

const messy = () => make('Half Readable Traders LLP', [
  { id: 'M1', form: 'Accounts', filed: '2020-10-11', financial_year: '2019-20', unit: 'lakhs', revenue: 80, profit: 5 },
  { id: 'M2', form: 'Accounts', filed: '2021-02-31', financial_year: '2020-21', unit: 'lakhs', revenue: 95, profit: 6 },
  { id: 'M3', form: 'Accounts', filed: '2022-10-11', financial_year: '2021-22', unit: 'dollars', revenue: 120, profit: 9 },
  { id: 'M4', form: 'Director joined', filed: '05/06/2021', financial_year: null, name: 'R. Pillai' },
  { form: 'Accounts', filed: '2023-10-11' },
  null,
])

/** 45 years and more than 500 filings, with names long enough to break a careless layout. */
const long = () => {
  const name = 'Shri Venkateswara Bharatiya Agricultural Implements, Irrigation Equipment and Rural Infrastructure Manufacturing Company (India) Private Limited'
  const filings: unknown[] = [{ id: 'L1', form: 'Incorporation', filed: '1980-04-02', financial_year: null, directors: ['Venkatanarasimharajuvaripeta Subrahmanyam Lakshminarayanan', 'Asha Rao'], capital_inr: 1000000 }]
  for (let i = 0; i < 45; i++) {
    const y = 1980 + i
    const revenue = Math.round(80 * 1.13 ** i * (1 + 0.12 * Math.sin(i * 1.7)) * 10) / 10
    filings.push(
      { id: `L${y}A`, form: 'Accounts', filed: `${y + 1}-10-20`, financial_year: fy(y), unit: 'lakhs', revenue, profit: Math.round(revenue * 0.09 * Math.sin(i * 0.9 + 1) * 10) / 10 },
      { id: `L${y}R`, form: 'Annual return', filed: `${y + 1}-11-20`, financial_year: fy(y), shareholders: 2 + i },
    )
    for (let k = 0; k < 10; k++) filings.push({ id: `L${y}D${k}`, form: k % 2 ? 'Director left' : 'Director joined', filed: `${y}-0${5 + (k >> 1)}-1${k % 2}`, financial_year: null, name: `Director ${y}-${(k >> 1) + 1}` })
  }
  return make(name, filings)
}

export interface Sample { key: string; label: string; hint: string; text: () => string }

export const SAMPLES: Sample[] = [
  { key: 'tarangini', label: 'Tarangini Packaging', hint: 'The original filings', text: () => original },
  { key: 'clean', label: 'Nothing wrong', hint: 'A small company with tidy filings', text: clean },
  { key: 'messy', label: 'Some bad entries', hint: 'Missing fields, an unknown unit, an impossible date', text: messy },
  { key: 'long', label: 'Very long', hint: '45 years and over 500 filings', text: long },
  { key: 'empty', label: 'No filings', hint: 'A company with an empty list', text: () => make('Just Registered Private Limited', []) },
  { key: 'broken', label: 'Broken file', hint: 'Cut off part way through', text: () => original.slice(0, 400) },
]

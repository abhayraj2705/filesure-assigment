# Company story

Turns a company's raw filings into a story a business owner can read in a minute, and shows every problem found in the data.

The company, Tarangini Packaging Private Limited, and all its figures are made up. Take-home project for FileSure.

## Run it

```
npm install
npm run dev      # local page
npm test         # engine tests
npm run build    # static site in dist/
```

## How it works

```
JSON -> parse -> normalise -> rules -> narrate -> page
```

- `src/engine/` turns text into a story. It has no page code and makes no network calls.
- `src/engine/rules/` holds the checks. To add one, write a function that returns findings and add it to `rules/index.ts`.
- `src/ui/` draws the story.
- `src/data/filings.json` is the original file, unchanged.

Files a visitor opens are read in their browser and not uploaded.

## Problems found in the filings

| Problem | What the page does |
|---|---|
| S1081 appears twice | Counts it once |
| One date is written 29/10/2019 | Reads it day first |
| Rupees, lakhs and crores are mixed | Converts to one unit |
| 2023-24 is filed as 8.91 lakhs, between years of 638 and 1,124.6 lakhs | Reads it as crores, marks it as our correction, shows the filed value |
| No accounts for 2020-21 | Leaves a gap, with no estimate |
| 2021-22 was filed twice | Uses the revised version, shows what changed |
| A loan is repaid before it was registered | Keeps it beside the loan with "date unclear" |

Five quieter points are listed on the page too.

## Try other input

Add `?sample=` to the address: `clean`, `messy`, `long`, `empty` or `broken`.

## Limits

- The unit check changes a figure only when the years on both sides agree. A wrong unit in the first or last year is reported, not fixed.
- Neighbouring years that both look wrong are reported, not fixed. So is a year next to a gap, or one that is out by anything other than 100 times.
- A real collapse and recovery of about 100 times would look the same as a wrong unit, and would be "corrected". The page marks every correction and shows the filed value for this reason.
- The page never says why something happened, because the filings do not.

See [the implementation plan](docs/PLAN.md) for the reasoning.

The choices the AI made, and its mistakes, are in [the decision log](docs/DECISIONS.md).

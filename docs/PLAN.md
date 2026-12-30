# Implementation plan: a company's story

**Goal:** a business owner opens the page and understands Tarangini Packaging in one minute, including which numbers to be careful with.

**Deadline:** Thursday 31 December 2026, 11:59 pm IST. Feature freeze at noon that day; the rest is for the video, chat export and checks.

---

## 1. What the data says

19 entries, 18 distinct filings, 2016 to 2025.

### Clean yearly figures (₹ lakh)

These are the expected values for the tests.

| Year | Revenue | Profit | Margin | Status |
|---|---:|---:|---:|---|
| 2016-17 | 18.4 | -3.1 | -16.8% | Converted from rupees. Part year: company began 11 Jul 2016 |
| 2017-18 | 96.4 | 4.1 | 4.3% | As filed |
| 2018-19 | 214.7 | 18.2 | 8.5% | As filed; duplicate removed |
| 2019-20 | 198.3 | -22.6 | -11.4% | As filed |
| 2020-21 | none | none | none | **No accounts in the data** |
| 2021-22 | 412.9 | 29.8 | 7.2% | Revised filing used |
| 2022-23 | 638.0 | 54.0 | 8.5% | Converted from crore |
| 2023-24 | 891.0 | 77.0 | 8.6% | **Corrected by us**; filed as 8.91 and 0.77 lakh |
| 2024-25 | 1,124.6 | 102.3 | 9.1% | As filed |

### The story

1. **2016-19, starting up.** Two directors, ₹1 lakh capital. First-year loss, then two profitable years. Raises ₹45 lakh from new shares in Feb 2019 (15,000 shares, ₹300 each).
2. **2020, the setback.** Registers a ₹1.2 crore loan in January. 2019-20 ends with revenue down 7.6% and a ₹22.6 lakh loss. In December, Arvind Rao leaves the board and Farah Khan joins.
3. **2020-21, the blank.** No accounts in the data.
4. **2021-25, the climb.** Back in profit; revenue goes from ₹4.13 crore to ₹11.25 crore. Growth is slowing each year (55%, 40%, 26%) while margin improves.

**Do not claim causes.** The filings do not say why the loss happened. In particular, 2019-20 ended on 31 March 2020, so "because of Covid" would be a guess.

---

## 2. Problems in the data

### Must handle

| # | Problem | Evidence | What we do | Certainty |
|---|---|---|---|---|
| 1 | Same filing twice | S1081 appears twice, identical except date format | Count once | Certain |
| 2 | Mixed date formats | `29/10/2019` among `YYYY-MM-DD` | Read as 29 Oct 2019; 29 cannot be a month | Certain |
| 3 | Mixed units | Rupees, lakhs and crores | Convert all to one unit | Certain |
| 4 | Wrong unit label | S1239: 8.91 "lakhs" sits between ₹638 lakh and ₹1,124.6 lakh | Read as crore, mark as corrected, show the filed value | Very likely |
| 5 | Missing year | No accounts for 2020-21 | Leave a visible gap; never join the line or estimate | Certain it is absent here; unknown whether it was filed |
| 6 | Two versions of one year | S1166, then S1171 marked "Revised" | Use the revised one and show the change: revenue +₹10 lakh, profit -₹1.7 lakh | Certain |
| 7 | Loan repaid before it existed | S1190 repaid 30 Jun 2019; S1102 registered 20 Jan 2020; same bank and amount | Show as repaid, date unclear; do not place it in 2019 | Certain the dates conflict; true date unknown |

### Worth a quieter note

| # | Observation | Handling |
|---|---|---|
| 8 | Annual returns exist only for 2016-17, 2017-18 and 2022-23 | Say they are absent from this file, not "never filed" |
| 9 | Shareholders go from 2 to 5 with no yearly trail | Say it happened between Nov 2018 and Nov 2023 |
| 10 | First year is under 9 months | Do not headline 2017-18's growth as like-for-like |
| 11 | S1129 (Jan 2021) is numbered before S1130 and S1131 (Dec 2020) | Sort by date, not by ID or file order |

### Traps: things that look wrong but may not be

- **Accounts filed 12 Jan 2021 look late.** AGMs for 2019-20 were generally extended to 31 Dec 2020, which put the accounts deadline as late as 30 Jan 2021. Do not call it late.
- **The two losses are real figures**, not sign errors. Nothing contradicts them.
- **The 2024-25 annual return** would normally come weeks after the accounts. The data stops at 30 Oct 2025, so it may simply not have been due. Treat separately from the other missing returns.
- **Loan date hint.** S1190's number falls between filings from Dec 2022 and Oct 2023, so 30 Jun 2023 is plausible. But item 11 shows numbers do not strictly follow dates. Offer it as a hint only.
- **Filing date is not event date.** Say "recorded in Dec 2020", not "left on 2 Dec".

---

## 3. Page

One page, in reading order:

1. **Header.** Company name, one-sentence story, four facts: latest revenue, latest profit, years covered, points to check. Clearly says the company is made up.
2. **Revenue and profit chart.** Visible gap for 2020-21, distinct mark for the corrected year, losses below zero. Tap a year for its figures and source filing.
3. **Year by year.** One card per financial year, plain sentence first, filings underneath.
4. **What we found in the data.** Each problem as: what we saw, what we did, how sure we are, source filing.
5. **All filings.** Original values, untouched, for a CA or lawyer to check.
6. **Open another file**, from the top bar. Paste or choose a JSON file, plus samples for tidy, messy, very long, empty and broken input. `?sample=long` opens one directly.

Section 6 exists because the brief judges "what it shows when the input is empty, wrong, or very long". Files are read in the browser and never uploaded.

### Design rules

- Same ideas filesure.in uses: every value links to its source, and derived figures are labelled.
- Indian number style: ₹11.25 crore, ₹54 lakh, 1,00,000.
- Never use colour alone for loss, corrected or missing.
- Design at 360 px first, then laptop. No sideways page scroll.
- filesure.in uses purple on white with navy text and a clean sans-serif. This page uses the same family of colours, without its logo.

---

## 4. Architecture

React, TypeScript, Vite, plain CSS variables, Zod, Vitest. No backend, no AI at run time.

```
JSON -> parse -> normalise -> reconcile -> narrate -> UI
        shape    dates,       duplicates,   sentences
        errors   units        revisions,    from facts
                              gaps, conflicts
```

```
src/
  engine/       pure functions, no React
    parse.ts  normalise.ts  narrate.ts  format.ts  types.ts  index.ts
    rules/      one file per kind of check; this is the reconcile step
  ui/           Summary, Chart, Years, Findings, Filings, OpenFile
  data/         filings.json (original), samples.ts
tests/
```

Principles:

- **Never change the original.** Each clean figure carries its source ID, filed value and reason for any change.
- **Rules are general.** No company name, filing ID or year appears in engine code. A second made-up company in the tests proves it.
- **One bad filing does not break the page.** It is set aside and listed.
- **Adding a check means adding one file.** This also suits the live round, where a change must be made on the spot.

### The rule most likely to go wrong: wrong unit

Correct a year only when all are true:

1. As filed, revenue is more than 20 times away from **both** neighbouring years.
2. Multiplying or dividing by 100 puts it within 3 times of both.
3. The neighbours are the years directly before and after, not years across a gap.
4. Neither neighbour looks wrong in the same way. If one does, the evidence is circular, so report both and change neither.

An earlier draft had another condition, "profit scales by the same factor". It was dropped: one unit label covers both numbers, so profit always scales with revenue and the check could never fail.

If only one neighbour exists, flag it and leave the number alone. Real growth of 5.2 times from 2016-17 to 2017-18 must not trigger it.

### Decided against

| Option | Why not |
|---|---|
| AI-written story at run time | Can invent facts, needs a key, differs per visit |
| Backend or database | Nothing to store |
| Chart library | Gap and corrected marks are simple in SVG, and smaller |
| Estimating 2020-21 | Would present a guess as a filing |

---

## 5. Build order

Each step ends with something to check, and a commit.

1. **Engine:** types, parse, normalise, reconcile. *Check:* tests match the table in section 1.
2. **Findings and narration.** *Check:* all 7 main problems found; second company works; no causes claimed.
3. **Page structure and copy**, unstyled. *Check:* someone else reads it and retells the story in a minute.
4. **Chart and design.** *Check:* 360, 768 and 1440 px.
5. **Input states:** empty, not JSON, wrong shape, no accounts, one year, 500 filings, very long names.
6. **Deploy, then finish:** keyboard, contrast, page title and share preview. *Check:* live link in a private window on a phone.
7. **README** with decisions and limits.

If time runs short, cut from the bottom of this list: share preview, 500-filing polish, filing filters. Never cut the findings section, the mobile layout or the error states.

---

## 6. Open decisions

Built with the suggested options so far. Each is still open to change.

| # | Question | Suggested | Case against |
|---|---|---|---|
| A | Chart the corrected or the filed 2023-24 figure? | Corrected, clearly marked, filed value beside it | A lawyer may prefer nothing altered; alternative is a "show as filed" switch |
| B | Where does the loan repayment go? | "Date unclear" note beside the loan | Placing it in Jun 2023 reads better but rests on a hint |
| C | Include "Try another file"? | Yes | Adds work; without it, the error states cannot be seen |

---

## 7. Submission checklist

- [ ] Live link opens in a private window without signing in
- [ ] Public GitHub repo, everything pushed
- [ ] Every AI chat exported by browser extension into `ai-chats/` as `.md`, opened and checked
- [ ] Share links for the same chats
- [ ] Video, 5 to 10 minutes, camera on, not scripted
- [ ] Real examples noted for the video: one thing the AI got wrong, how it was noticed, how it was fixed

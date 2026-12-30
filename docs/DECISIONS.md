# Decisions made by the AI

**What this is:** a summary written by Claude, the AI used to build this project, on 30 December 2026. It is not a chat transcript. The unedited chats belong in [`ai-chats/`](../ai-chats/).

## What Abhay asked for

- Create the repository and a proper implementation plan from the brief and the filings.
- Check the GitHub repository and start building.
- Export the chats and list the decisions the AI took.

The project was built in at least two AI sessions. The first is the Claude chat that made the plan and the first version. The second made eight commits on the evening of 30 December. This log was written in the first session, so **the second is described only from its commit messages and code**. What Abhay asked for there is not known here.

Within the first session, everything below was proposed or chosen by the AI, and Abhay had not confirmed or rejected it when this was written.

## Put to Abhay as questions, then built with the AI's suggestion

| Decision | Reason | Case against |
|---|---|---|
| Chart 2023-24 as ₹8.91 crore, not the filed 8.91 lakhs | It fits between ₹6.38 crore and ₹11.25 crore | It changes a filed figure, so it is marked as our correction with the filed value beside it |
| Mark the loan repayment "date unclear" | It is dated 30 Jun 2019, before the loan was registered on 20 Jan 2020 | June 2023 is plausible from its place in the file, but that is only a hint |
| Let visitors open their own file | The brief judges empty, wrong and very long input | More to build and test |

## Data

| Decision | Reason |
|---|---|
| Count S1081 once | The two entries differ only in date format |
| Read 29/10/2019 as 29 October | There is no 29th month |
| Convert rupees, lakhs and crores to one unit | Years cannot be compared otherwise |
| Use the revised 2021-22 accounts | The later filing is marked "Revised" |
| Leave 2020-21 empty | An estimate would look like a filing |
| Do not call the January 2021 accounts late | Most companies were given until 30 January 2021 for that year |
| Do not say a missing annual return was "never filed" | The file only shows that it is absent here |
| Never give a reason for a loss | The filings do not state one |

## Architecture

| Decision | Reason | Decided against |
|---|---|---|
| React, TypeScript and Vite | Suits a small static page, and matches Abhay's experience for the live round | A backend, because nothing needs storing |
| Keep the story engine separate from the page | It can be tested alone | Cleaning data inside page components |
| One file for each kind of check | A new check can be added without touching the others | One large function |
| Fixed sentence templates | Same input, same words, no invented facts | AI-written text while the page runs |
| Change a wrong unit only when both neighbouring years agree | One neighbour is not enough proof | Fixing every large jump |
| Set bad entries aside and list them | One bad entry should not break the page | Rejecting the whole file |

## Design

| Decision | Reason |
|---|---|
| Purple, white and navy | Fits filesure.in; its logo is not used |
| Two charts, with profit on a larger scale | Profit is too small to read on the revenue scale |
| Stripes for the corrected year, a dashed box for the missing one | Does not rely on colour alone |
| Problems listed least certain first | Those most need the reader's judgement |
| Every figure links to its original filing | A CA or lawyer can check it |

## What the AI got wrong

| Mistake | How it was noticed | What changed |
|---|---|---|
| The plan had a third test for a wrong unit: "profit scales by the same factor" | While writing the rule: one unit label covers both numbers, so the test could never fail | Dropped, and noted in the plan |
| "Profit or loss" ran into the missing-year box on phones | Looking at a 360 px screenshot | The box was split in two |
| The very long sample said "the setback" when there were several | Reading the page text | It now says "the latest setback" |
| It said the GitHub login was invalid | Trying to create the repository showed the login worked, but new repositories were not allowed | Corrected in the chat; Abhay created the repository |

## Changes from the second session

| Change | Reason given in the commit |
|---|---|
| Leave neighbouring years alone when both look wrong | A correct year between two mislabelled years was itself being changed |
| Do not use years across a gap to correct a unit | The page called such a year "the year before", which was false |
| Say a corrected figure is "close to both" neighbours | It is not always between them |
| Correct units only by a factor of 100 | The rule tried every unit, which the plan did not ask for |
| Document the limits of the unit check | Covers real collapses, gaps and neighbouring years that both look wrong |
| Say when accounts are present but not usable | The page wrongly said there were none |
| Prefer the revised accounts when a date cannot be read | An unreadable date let the original figures win |
| Link each year card to its accounts | Three years showed no source |

Several of these fix mistakes the AI made in the first session.

## Known gaps

- An automated accessibility check gives one warning: the chart's screen-reader labels give full amounts, which do not match the short numbers shown.
- A wrong unit in the first or last year is reported, not fixed.
- Neighbouring years that both look wrong, and years beside a gap, are reported or left as filed, not fixed.
- A real collapse and recovery of about 100 times would be "corrected" by mistake. Every correction is marked and shows the filed value for this reason.

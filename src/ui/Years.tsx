import { useState } from 'react'
import { day, fyLabel } from '../engine/format'
import { eventSentence, yearSentence } from '../engine/narrate'
import type { Story, StoryEvent } from '../engine/types'
import { Source } from './Source'

const FIRST = 12

export function Years({ story, showFiling }: { story: Story; showFiling: (id: string) => void }) {
  const [all, setAll] = useState(false)
  const hidden = all || story.years.length <= FIRST ? 0 : story.years.length - FIRST
  if (!story.years.length && !story.undated.length) return null

  return (
    <section className="wrap" aria-labelledby="years">
      <h2 id="years">Year by year</h2>
      <p className="lead">Each year runs from April to March. Dates are when a form was filed, not always when the event happened.</p>
      {hidden > 0 && <button className="button quiet more" onClick={() => setAll(true)}>Show {hidden} earlier years</button>}
      <ol className="years">
        {story.years.slice(hidden).map((y) => {
          const f = y.figures
          return (
            <li key={y.fy} className={f ? (f.profit < 0 ? 'loss' : '') : 'missing'}>
              <h3>{fyLabel(y.fy)}</h3>
              <div>
                <p className="sentence">
                  {yearSentence(y, story.years)}
                  {(f || y.unusable) && <>{' '}<Source id={f?.source ?? y.unusable!} show={showFiling} /></>}
                  {f?.corrected && <>{' '}<span className="tag">Unit corrected by us</span></>}
                  {f?.replaced && <>{' '}<span className="tag">Revised figures</span></>}
                  {f?.partYear && <>{' '}<span className="tag">Part year</span></>}
                </p>
                <Events events={y.events.filter((e) => e.filing.kind !== 'accounts')} showFiling={showFiling} />
              </div>
            </li>
          )
        })}
      </ol>
      {story.undated.length > 0 && <div className="undated"><h3>Date not known</h3><Events events={story.undated} showFiling={showFiling} /></div>}
    </section>
  )
}

function Events({ events, showFiling }: { events: StoryEvent[]; showFiling: (id: string) => void }) {
  const [all, setAll] = useState(false)
  if (!events.length) return null
  const shown = all ? events : events.slice(0, 4)
  return (
    <>
      <ul className="events">
        {shown.map((e) => (
          <li key={e.filing.index}>
            <span className="when">{e.dateUnclear || !e.filing.date ? 'Date unclear' : day(e.filing.date)}</span>
            <span>{eventSentence(e)} <Source id={e.filing.id} show={showFiling} /></span>
          </li>
        ))}
      </ul>
      {events.length > shown.length && <button className="text-button" onClick={() => setAll(true)}>Show {events.length - shown.length} more events</button>}
    </>
  )
}

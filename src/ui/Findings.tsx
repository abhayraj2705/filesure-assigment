import type { Finding } from '../engine/types'
import { Source } from './Source'

export function Findings({ findings, showFiling }: { findings: Finding[]; showFiling: (id: string) => void }) {
  const main = findings.filter((f) => f.level === 'main')
  const notes = findings.filter((f) => f.level === 'note')
  return (
    <section className="findings" aria-labelledby="problems">
      <div className="wrap">
        <h2 id="problems">Problems in the data, and what we did</h2>
        {main.length ? <>
          <p className="lead">The ones we are least sure about come first. The original filings are never changed.</p>
          <ul className="problems">{main.map((f) => <Problem key={f.id} f={f} showFiling={showFiling} />)}</ul>
        </> : <p className="lead">We checked for repeated filings, mixed units and dates, missing years, unlikely jumps and events in an impossible order, and found none.</p>}
        {notes.length > 0 && <>
          <h3 className="sub">Also worth knowing</h3>
          <ul className="notes">
            {notes.map((f) => (
              <li key={f.id}><details><summary>{f.title}</summary><p>{f.saw}</p><p>{f.did}</p><Sources f={f} showFiling={showFiling} /></details></li>
            ))}
          </ul>
        </>}
      </div>
    </section>
  )
}

function Problem({ f, showFiling }: { f: Finding; showFiling: (id: string) => void }) {
  return (
    <li>
      <div>
        <h3>{f.title}</h3>
        <p>{f.saw}</p>
        <p>{f.did}</p>
        <Sources f={f} showFiling={showFiling} />
      </div>
      <dl>
        <div><dt>In the filings</dt><dd>{f.filed}</dd></div>
        <div><dt>On this page</dt><dd className="used">{f.used}</dd></div>
        <div><dt>How sure we are</dt><dd className={`sure ${f.certainty === 'Certain' ? 'full' : f.certainty === 'Very likely' ? 'most' : 'low'}`}>{f.certainty}</dd></div>
      </dl>
    </li>
  )
}

function Sources({ f, showFiling }: { f: Finding; showFiling: (id: string) => void }) {
  if (!f.sources.length) return null
  return (
    <p className="sources">
      {f.sources.length === 1 ? 'Filing' : 'Filings'} {f.sources.slice(0, 6).map((id, i) => <span key={`${id}-${i}`}><Source id={id} show={showFiling} /> </span>)}
      {f.sources.length > 6 && `and ${f.sources.length - 6} more`}
    </p>
  )
}

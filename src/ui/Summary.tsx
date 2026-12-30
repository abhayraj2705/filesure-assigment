import { fyLabel, list, money } from '../engine/format'
import type { Story } from '../engine/types'

export function Summary({ story }: { story: Story }) {
  const latest = story.years.findLast((y) => y.figures)
  const main = story.findings.filter((f) => f.level === 'main').length
  const board = story.board.length > 3 ? `${story.board.slice(0, 2).join(', ')} and ${story.board.length - 2} more` : list(story.board)
  return (
    <section className="summary">
      <div className="wrap">
        <h1>{story.company}</h1>
        {story.note && <p className="note">{story.note}</p>}
        <p className="headline">{story.headline}</p>
        {story.chapters.length > 0 && <div className="chapters">{story.chapters.map((c) => <p key={c}>{c}</p>)}</div>}
        <dl className="facts">
          {latest?.figures && <>
            <div><dt>Revenue, {fyLabel(latest.fy)}</dt><dd>{money(latest.figures.revenue)}</dd></div>
            <div><dt>{latest.figures.profit < 0 ? 'Loss' : 'Profit'}, {fyLabel(latest.fy)}</dt><dd>{money(Math.abs(latest.figures.profit))}</dd></div>
          </>}
          {board && <div><dt>On the board</dt><dd>{board}</dd></div>}
          <div><dt>Problems in the data</dt><dd>{main ? <a href="#problems">{main} found and handled</a> : 'None found'}</dd></div>
        </dl>
      </div>
    </section>
  )
}

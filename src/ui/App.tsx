import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { SAMPLES } from '../data/samples'
import { tellStory } from '../engine'
import type { Story } from '../engine/types'
import { Chart } from './Chart'
import { Filings } from './Filings'
import { Findings } from './Findings'
import { OpenFile } from './OpenFile'
import { Summary } from './Summary'
import { Years } from './Years'

/** ?sample=long opens a sample directly, so any state can be shared as a link. */
const sampleFromUrl = () => SAMPLES.find((s) => s.key === new URLSearchParams(location.search).get('sample')) ?? SAMPLES[0]!

const setUrl = (sample: string | null) => {
  const url = new URL(location.href)
  if (sample && sample !== SAMPLES[0]!.key) url.searchParams.set('sample', sample)
  else url.searchParams.delete('sample')
  url.hash = ''
  history.replaceState(null, '', url)
}

export function App() {
  const [text, setText] = useState(() => sampleFromUrl().text())
  const [opened, setOpened] = useState(0)
  const dialog = useRef<HTMLDialogElement>(null)
  const top = useRef<HTMLElement>(null)
  const result = useMemo(() => tellStory(text), [text])

  const open = (next: string, sample: string | null) => {
    dialog.current?.close()
    setText(next)
    setOpened((n) => n + 1)
    setUrl(sample)
  }

  useEffect(() => {
    document.title = result.ok ? `${result.story.company}: the story in its filings` : result.title
  }, [result])

  // After a new file opens, start the reader (and a screen reader) at the top.
  useEffect(() => {
    if (!opened) return
    window.scrollTo(0, 0)
    top.current?.focus({ preventScroll: true })
  }, [opened])

  const chooseFile = () => dialog.current?.showModal()

  return (
    <>
      <header className="bar">
        <div className="wrap bar-row">
          <span className="brand">Company story</span>
          <button className="button quiet" onClick={chooseFile}>Open another file</button>
        </div>
      </header>
      <main ref={top} tabIndex={-1}>
        {result.ok ? (
          <StoryPage key={opened} story={result.story} />
        ) : (
          <section className="wrap problem" role="alert">
            <h1>{result.title}</h1>
            <p>{result.help}</p>
            <div className="actions">
              <button className="button" onClick={chooseFile}>Open another file</button>
              <button className="button quiet" onClick={() => open(SAMPLES[0]!.text(), null)}>Back to {SAMPLES[0]!.label}</button>
            </div>
          </section>
        )}
      </main>
      <footer className="wrap foot">
        <p>Made from the company’s own filings. This is a reading aid, not legal or financial advice. Check the original filings before you rely on a figure.</p>
      </footer>
      <OpenFile dialog={dialog} onOpen={open} />
    </>
  )
}

function StoryPage({ story }: { story: Story }) {
  const [target, setTarget] = useState<{ id: string; at: number } | null>(null)
  const showFiling = useCallback((id: string) => setTarget({ id, at: Date.now() }), [])
  return (
    <>
      <Summary story={story} />
      {story.years.some((y) => y.figures) && <Chart story={story} showFiling={showFiling} />}
      <Years story={story} showFiling={showFiling} />
      <Findings findings={story.findings} showFiling={showFiling} />
      <Filings story={story} target={target} />
    </>
  )
}

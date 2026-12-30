import { useState, type RefObject } from 'react'
import { SAMPLES } from '../data/samples'

const MAX_MB = 5

export function OpenFile({ dialog, onOpen }: { dialog: RefObject<HTMLDialogElement | null>; onOpen: (text: string, sample: string | null) => void }) {
  const [pasted, setPasted] = useState('')
  const [error, setError] = useState('')

  const read = async (input: HTMLInputElement) => {
    const file = input.files?.[0]
    input.value = '' // so the same file can be chosen again after fixing it
    if (!file) return
    if (file.size > MAX_MB * 1024 * 1024) return setError(`${file.name} is larger than ${MAX_MB} MB. Choose a smaller file.`)
    try {
      const text = await file.text()
      setError('')
      onOpen(text, null)
    } catch {
      setError(`${file.name} could not be read. Try choosing it again.`)
    }
  }

  return (
    <dialog ref={dialog} className="open-file" aria-labelledby="open-title" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
      <div className="dialog-body">
        <div className="dialog-top">
          <h2 id="open-title">Open another file</h2>
          <button className="button quiet" onClick={() => dialog.current?.close()}>Close</button>
        </div>
        <p>Your file is read on this device and is not uploaded.</p>
        <label className="button file">Choose a JSON file
          <input type="file" accept=".json,application/json" onChange={(e) => void read(e.currentTarget)} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <label className="paste" htmlFor="pasted">Or paste the filings</label>
        <textarea id="pasted" rows={4} spellCheck={false} value={pasted} placeholder={'{ "company": "…", "filings": [ … ] }'} onChange={(e) => setPasted(e.target.value)} />
        <button className="button" disabled={!pasted.trim()} onClick={() => onOpen(pasted, null)}>Tell the story</button>
        <h3>Or try a sample</h3>
        <ul className="samples">
          {SAMPLES.map((s) => <li key={s.key}><button onClick={() => onOpen(s.text(), s.key)}><b>{s.label}</b><span>{s.hint}</span></button></li>)}
        </ul>
      </div>
    </dialog>
  )
}

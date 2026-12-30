/** A filing number that jumps to the original entry. */
export function Source({ id, show }: { id: string; show: (id: string) => void }) {
  return <button className="source" onClick={() => show(id)} aria-label={`Show filing ${id}`}>{id}</button>
}

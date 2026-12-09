import { useMemo, useState, type ReactNode } from 'react'
import { Tags, Pencil, Check, X, Trash2, Plus } from 'lucide-react'
import { useStore, type RenameKind } from '../../lib/store'
import { Card, CardTitle, Segmented } from '../../components/ui'
import { useToast } from '../../components/Toast'
import { byPerson, byShow, byVenue } from '../../lib/stats'
import { categoryColour } from '../../lib/categories'
import { plural } from '../../lib/format'

export function ManageCard() {
  const { visits, settings, updateSettings, rename } = useStore()
  const toast = useToast()
  const [tab, setTab] = useState<RenameKind>('category')
  const [newCat, setNewCat] = useState('')

  const rows = useMemo(() => {
    if (tab === 'venue') return byVenue(visits).map((g) => ({ name: g.name, count: g.count }))
    if (tab === 'person') return byPerson(visits).map((g) => ({ name: g.name, count: g.count }))
    if (tab === 'title') return byShow(visits).map((g) => ({ name: g.name, count: g.count }))
    if (tab === 'tag' || tab === 'format') {
      const counts = new Map<string, number>()
      for (const v of visits) for (const x of tab === 'tag' ? (v.tags ?? []) : v.format ? [v.format] : []) counts.set(x, (counts.get(x) ?? 0) + 1)
      return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count }))
    }
    const counts = new Map<string, number>()
    for (const v of visits) counts.set(v.category, (counts.get(v.category) ?? 0) + 1)
    return [...new Set([...settings.categories, ...counts.keys()])].map((c) => ({ name: c, count: counts.get(c) ?? 0 }))
  }, [tab, visits, settings.categories])

  return (
    <Card>
      <CardTitle icon={Tags}>Tidy up</CardTitle>
      <p className="mb-3 text-sm text-muted">Rename to fix typos. Renaming one to match another merges them.</p>
      <div className="no-scrollbar mb-3 overflow-x-auto">
        <Segmented<RenameKind>
          label="What to manage"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'category', label: 'Categories' },
            { value: 'venue', label: 'Venues' },
            { value: 'person', label: 'People' },
            { value: 'title', label: 'Shows' },
            { value: 'format', label: 'Formats' },
            { value: 'tag', label: 'Tags' },
          ]}
        />
      </div>
      {rows.length === 0 ? (
        <p className="py-4 text-sm text-muted">Nothing here yet.</p>
      ) : (
        <ul className="max-h-96 divide-y divide-line overflow-auto rounded-2xl ring-1 ring-line">
          {rows.map((r) => (
            <RenameRow
              key={r.name}
              name={r.name}
              count={r.count}
              dot={tab === 'category' ? categoryColour(r.name) : undefined}
              onRename={(to) => {
                const n = rename(tab, r.name, to)
                toast({ message: `Renamed to “${to}”${n ? ` in ${plural(n, 'show')}` : ''}` })
              }}
              onRemove={
                tab === 'category' && r.count === 0
                  ? () => updateSettings({ categories: settings.categories.filter((c) => c !== r.name) })
                  : undefined
              }
            />
          ))}
        </ul>
      )}
      {tab === 'category' && (
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            const c = newCat.trim()
            if (c && !settings.categories.includes(c)) updateSettings({ categories: [...settings.categories, c] })
            setNewCat('')
          }}
        >
          <input className="input" placeholder="New category, e.g. Cabaret" value={newCat} onChange={(e) => setNewCat(e.target.value)} />
          <button className="btn-ghost shrink-0" disabled={!newCat.trim()}>
            <Plus className="h-4 w-4" /> Add
          </button>
        </form>
      )}
    </Card>
  )
}

function RenameRow({
  name,
  count,
  dot,
  onRename,
  onRemove,
}: {
  name: string
  count: number
  dot?: string
  onRename: (to: string) => void
  onRemove?: () => void
}) {
  const [editing, setEditing] = useState(false)
  const [val, setVal] = useState(name)
  return (
    <li className="flex items-center gap-2 bg-surface-2 px-3 py-2">
      {editing ? (
        <form
          className="flex flex-1 items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (val.trim() && val.trim() !== name) onRename(val.trim())
            setEditing(false)
          }}
        >
          <input autoFocus className="input py-2!" value={val} onChange={(e) => setVal(e.target.value)} aria-label={`Rename ${name}`} />
          <IconBtn label="Save">
            <Check className="h-4 w-4" />
          </IconBtn>
          <IconBtn
            label="Cancel"
            type="button"
            onClick={() => {
              setVal(name)
              setEditing(false)
            }}
          >
            <X className="h-4 w-4" />
          </IconBtn>
        </form>
      ) : (
        <>
          {dot && <span className="h-2.5 w-2.5 rounded-full" style={{ background: dot }} />}
          <span className="min-w-0 flex-1 truncate">{name}</span>
          <span className="text-sm text-muted tabular-nums">{count}</span>
          <IconBtn label={`Rename ${name}`} type="button" onClick={() => setEditing(true)}>
            <Pencil className="h-4 w-4" />
          </IconBtn>
          {onRemove && (
            <IconBtn label={`Remove ${name}`} type="button" onClick={onRemove}>
              <Trash2 className="h-4 w-4" />
            </IconBtn>
          )}
        </>
      )}
    </li>
  )
}

function IconBtn({
  label,
  children,
  type = 'submit',
  onClick,
}: {
  label: string
  children: ReactNode
  type?: 'submit' | 'button'
  onClick?: () => void
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-muted hover:bg-pink-50 hover:text-pink-600 dark:hover:bg-plum-700"
    >
      {children}
    </button>
  )
}

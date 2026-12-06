import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Palette, Cloud, Database, Download, Upload, Tags, Pencil, Check, X, Trash2, Smartphone, Sun, Moon, Monitor, RefreshCw, LogOut, Mail, Plus, Wand2,
} from 'lucide-react'
import { useStore, type RenameKind } from '../lib/store'
import { Card, CardTitle, PageHeader, Segmented } from '../components/ui'
import { useToast } from '../components/Toast'
import { toCSV, type ImportResult } from '../lib/csv'
import { parseImport, visitKey } from '../lib/importer'
import { fillAllMissing } from '../lib/catalogue'
import { ratingLabel } from '../lib/rating'
import { byPerson, byShow, byVenue } from '../lib/stats'
import { categoryColour } from '../lib/categories'
import type { ThemePref } from '../lib/types'
import { formatDate, plural, todayISO } from '../lib/format'

function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function Settings() {
  const { hash } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [hash])

  return (
    <div className="curtain-in mx-auto max-w-3xl space-y-5">
      <PageHeader kicker="Settings" title="Backstage" />
      <Appearance />
      <SyncCard />
      <DataCard />
      <ManageCard />
      <InstallCard />
      <DangerCard />
    </div>
  )
}

function Appearance() {
  const { settings, updateSettings } = useStore()
  return (
    <Card>
      <CardTitle icon={Palette}>Appearance</CardTitle>
      <Segmented<ThemePref>
        label="Theme"
        value={settings.theme}
        onChange={(theme) => updateSettings({ theme })}
        options={[
          { value: 'light', label: <span className="inline-flex items-center gap-1.5"><Sun className="h-4 w-4" />Light</span> },
          { value: 'dark', label: <span className="inline-flex items-center gap-1.5"><Moon className="h-4 w-4" />Dark</span> },
          { value: 'system', label: <span className="inline-flex items-center gap-1.5"><Monitor className="h-4 w-4" />Auto</span> },
        ]}
      />
      <p className="mt-2 text-sm text-muted">Dark mode is plum and gold, made for checking your diary in a dark auditorium.</p>
    </Card>
  )
}

/** Sync is a single switch. Signing in happens once (the email is remembered); after that it's just on or off. */
function SyncCard() {
  const { sync, settings, updateSettings } = useStore()
  const toast = useToast()
  const [email, setEmail] = useState(settings.syncEmail ?? '')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [url, setUrl] = useState(settings.supabaseUrl ?? '')
  const [key, setKey] = useState(settings.supabaseAnonKey ?? '')
  const on = sync.configured && !sync.paused && (!!sync.email || sent)

  const sendLink = async () => {
    setBusy(true)
    try {
      await sync.signIn(email.trim())
      updateSettings({ syncEmail: email.trim(), syncPaused: false })
      setSent(true)
    } catch (err) {
      toast({ message: err instanceof Error ? err.message : 'Couldn’t send the link' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <div id="sync" className="scroll-mt-24" />
      <CardTitle icon={Cloud}>Sync between devices</CardTitle>
      {!sync.configured ? (
        <>
          <p className="text-sm text-muted">Your diary is saved on this device. Sync keeps your phone and laptop in step and backs everything up.</p>
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer font-semibold text-pink-600 dark:text-pink-300">One-time setup</summary>
            <p className="mt-2 text-muted">Paste the two values from the Supabase project (the README explains the 5-minute setup).</p>
            <div className="mt-2 space-y-2">
              <input className="input" placeholder="Project URL (https://xxxx.supabase.co)" value={url} onChange={(e) => setUrl(e.target.value)} />
              <input className="input" placeholder="Anon public key" value={key} onChange={(e) => setKey(e.target.value)} />
              <button className="btn-primary" disabled={!url.trim() || !key.trim()} onClick={() => updateSettings({ supabaseUrl: url.trim(), supabaseAnonKey: key.trim() })}>
                Save
              </button>
            </div>
          </details>
        </>
      ) : (
        <div className="space-y-3">
          <label className="flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-2xl bg-surface-2 px-4 py-3 ring-1 ring-line">
            <span>
              <span className="block font-semibold">{on ? 'Sync is on' : 'Sync is off'}</span>
              <span className="block text-xs text-muted">
                {!on
                  ? 'Changes stay on this device until you switch it on.'
                  : sync.status === 'syncing'
                    ? 'Syncing…'
                    : sync.status === 'offline'
                      ? 'Offline: changes will sync when you’re back online.'
                      : sync.lastSync
                        ? `Last synced ${new Date(sync.lastSync).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}`
                        : sent && !sync.email
                          ? 'Waiting for you to tap the link in your email'
                          : ''}
              </span>
            </span>
            <input
              type="checkbox"
              className="peer sr-only"
              checked={on}
              onChange={(e) => {
                if (!e.target.checked) return updateSettings({ syncPaused: true })
                updateSettings({ syncPaused: false })
                if (!sync.email && settings.syncEmail) sendLink()
              }}
            />
            <span className="relative h-7 w-12 shrink-0 rounded-full bg-[var(--grid)] transition-colors peer-checked:bg-pink-500 peer-focus-visible:ring-2 peer-focus-visible:ring-pink-500 after:absolute after:top-1 after:left-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5" />
          </label>
          {sync.error && on && <p className="rounded-xl bg-pink-50 p-3 text-sm text-pink-800 dark:bg-pink-900/40 dark:text-pink-100">Sync problem: {sync.error}</p>}
          {!sync.email && !sent && (
            <form
              className="space-y-2"
              onSubmit={(e) => {
                e.preventDefault()
                sendLink()
              }}
            >
              <p className="text-sm text-muted">First time on this device: enter your email and tap the link it sends. You won’t be asked again.</p>
              <div className="flex gap-2">
                <input type="email" required className="input" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
                <button className="btn-primary shrink-0" disabled={busy}>
                  Send link
                </button>
              </div>
            </form>
          )}
          {sent && !sync.email && (
            <p className="rounded-2xl bg-pink-50 p-4 text-sm dark:bg-pink-900/30">
              <Mail className="mr-1 inline h-4 w-4 text-pink-500" /> Check <span className="font-semibold">{email}</span> and open the link on this device.
            </p>
          )}
          {sync.email && on && (
            <button className="btn-ghost" onClick={() => sync.syncNow()}>
              <RefreshCw className={`h-4 w-4 ${sync.status === 'syncing' ? 'animate-spin' : ''}`} /> Sync now
            </button>
          )}
          {sync.email && (
            <details className="text-xs text-muted">
              <summary className="cursor-pointer">Signed in as {sync.email}</summary>
              <button className="mt-2 inline-flex items-center gap-1 underline" onClick={() => sync.signOut()}>
                <LogOut className="h-3.5 w-3.5" /> Sign out of this device
              </button>
              {!import.meta.env.VITE_SUPABASE_URL && (
                <button className="mt-2 ml-4 underline" onClick={() => updateSettings({ supabaseUrl: '', supabaseAnonKey: '' })}>
                  Disconnect the Supabase project
                </button>
              )}
            </details>
          )}
        </div>
      )}
    </Card>
  )
}

function DataCard() {
  const { visits, updateVisit } = useStore()
  const toast = useToast()
  const [importing, setImporting] = useState(false)
  const gaps = useMemo(() => fillAllMissing(visits), [visits])

  return (
    <Card>
      <div id="data" className="scroll-mt-24" />
      <CardTitle icon={Database}>Your data</CardTitle>
      <p className="mb-3 text-sm text-muted">
        {plural(visits.length, 'show')} in your diary. Export a copy whenever you like; it’s yours.
      </p>
      <div className="flex flex-wrap gap-2">
        <button className="btn-ghost" disabled={!visits.length} onClick={() => download(`emmas-encore-${todayISO()}.csv`, toCSV([...visits].reverse()), 'text/csv')}>
          <Download className="h-4 w-4" /> Export CSV
        </button>
        <button className="btn-ghost" disabled={!visits.length} onClick={() => download(`emmas-encore-backup-${todayISO()}.json`, JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), visits }, null, 2), 'application/json')}>
          <Download className="h-4 w-4" /> Backup (JSON)
        </button>
        {!importing && (
          <button className="btn-primary" onClick={() => setImporting(true)}>
            <Upload className="h-4 w-4" /> Import past shows
          </button>
        )}
      </div>
      {importing && <ImportPanel onDone={() => setImporting(false)} />}
      <div className="mt-4 rounded-2xl bg-surface-2 p-4 ring-1 ring-line">
        <p className="flex items-center gap-2 font-semibold">
          <Wand2 className="h-4 w-4 text-pink-500" /> Fill in missing details
        </p>
        <p className="mt-1 text-sm text-muted">
          {gaps.size
            ? `${plural(gaps.size, 'show')} can borrow a venue, format, running time or origin from another visit to the same show, or from the built-in list of London shows. Nothing you’ve entered is changed.`
            : 'Nothing to fill in right now. New shows are filled in as you type the title.'}
        </p>
        {gaps.size > 0 && (
          <button
            className="btn-ghost mt-3"
            onClick={() => {
              for (const [id, patch] of gaps) updateVisit(id, patch)
              toast({ message: `Filled in details for ${plural(gaps.size, 'show')} ✨` })
            }}
          >
            Fill in {plural(gaps.size, 'show')}
          </button>
        )}
      </div>
    </Card>
  )
}

function ImportPanel({ onDone }: { onDone: () => void }) {
  const { visits, importVisits } = useStore()
  const toast = useToast()
  const fileRef = useRef<HTMLInputElement>(null)
  const [pasted, setPasted] = useState('')
  const [result, setResult] = useState<(ImportResult & { source: string }) | null>(null)

  const existing = useMemo(() => new Set(visits.map(visitKey)), [visits])
  const fresh = result ? result.visits.filter((v) => !existing.has(visitKey(v))) : []
  const dupes = result ? result.visits.length - fresh.length : 0
  const cats = useMemo(() => {
    const m = new Map<string, number>()
    for (const v of fresh) m.set(v.category, (m.get(v.category) ?? 0) + 1)
    return [...m.entries()].sort((a, b) => b[1] - a[1])
  }, [fresh])
  const years = fresh.length ? [Math.min(...fresh.map((v) => v.year)), Math.max(...fresh.map((v) => v.year))] : null
  const undated = fresh.filter((v) => !v.date).length
  const unrated = fresh.filter((v) => v.rating == null && !v.tenPlus).length

  return (
    <div className="sheet-in mt-4 space-y-4 rounded-2xl bg-pink-50/60 p-4 ring-1 ring-pink-200 dark:bg-pink-900/20 dark:ring-pink-900">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-lg font-bold">Import past shows</h3>
        <button className="rounded-full p-2 hover:bg-pink-100 dark:hover:bg-pink-900/50" aria-label="Close import" onClick={onDone}>
          <X className="h-5 w-5" />
        </button>
      </div>

      {!result ? (
        <>
          <ol className="list-decimal space-y-1 pl-5 text-sm text-muted">
            <li>In Excel, Numbers or Google Sheets, make sure the first row has headings.</li>
            <li>Select everything (including the headings), copy, and paste below. Or save as CSV and choose the file.</li>
          </ol>
          <textarea
            className="input min-h-32 font-mono text-xs!"
            placeholder={'Date\tShow\tTheatre\tRating\tPaid\tWith\n14/03/2026\tHamlet\tThe Old Vic\t9.5\t£45\tSophie'}
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            aria-label="Paste spreadsheet cells"
          />
          <div className="flex flex-wrap gap-2">
            <button className="btn-primary" disabled={!pasted.trim()} onClick={() => setResult({ ...parseImport(pasted), source: 'pasted cells' })}>
              Preview
            </button>
            <button className="btn-ghost" onClick={() => fileRef.current?.click()}>
              <Upload className="h-4 w-4" /> Choose a file
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.tsv,.txt,.json,text/csv,text/tab-separated-values,application/json"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0]
                e.target.value = ''
                if (f) setResult({ ...parseImport(await f.text(), f.name.toLowerCase()), source: f.name })
              }}
            />
          </div>
          <details className="text-sm text-muted">
            <summary className="cursor-pointer font-semibold">Which columns are understood?</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li><b>Needed:</b> show (or title), and a year or a date. Everything else is optional.</li>
              <li><b>Ratings (optional):</b> 1–10 with halves (7.5, 7½, 7,5 or 8/10), and 10+ (or 11).</li>
              <li><b>When:</b> a <i>year</i> column (2024), or dates like 14/03/2026, 14.3.26, 2026-03-14, 14 Mar 2026.</li>
              <li><b>Also optional:</b> venue (or theatre), category (musical, play, stand-up, gig, ballet… are matched up), time (matinee/evening), paid, retail / face value, seat, with (names split by ; or ,), notes, favourite (yes).</li>
            </ul>
          </details>
        </>
      ) : (
        <>
          {result.visits.length === 0 ? (
            <p className="font-semibold">No shows could be read from {result.source}.</p>
          ) : (
            <div>
              <p className="font-semibold">
                {fresh.length ? `Ready to add ${plural(fresh.length, 'show')}` : 'Everything here is already in your diary'}
                {years && <span className="font-normal text-muted"> · {years[0] === years[1] ? years[0] : `${years[0]} to ${years[1]}`}</span>}
              </p>
              {(undated > 0 || unrated > 0) && (
                <p className="text-sm text-muted">
                  {[undated && `${plural(undated, 'show')} with just a year`, unrated && `${plural(unrated, 'show')} not rated yet`].filter(Boolean).join(' · ')}. You can fill these in later.
                </p>
              )}
              {dupes > 0 && <p className="text-sm text-muted">{plural(dupes, 'show')} already in your diary will be skipped.</p>}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {cats.map(([c, n]) => (
                  <span key={c} className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-2.5 py-1 text-xs font-semibold ring-1 ring-line">
                    <span className="h-2 w-2 rounded-full" style={{ background: categoryColour(c) }} /> {c} {n}
                  </span>
                ))}
              </div>
              <div className="mt-3 overflow-x-auto rounded-xl ring-1 ring-line">
                <table className="w-full bg-surface-2 text-sm">
                  <thead className="text-left text-xs text-muted">
                    <tr>
                      <th className="px-3 py-2">Date</th>
                      <th className="px-3 py-2">Show</th>
                      <th className="px-3 py-2 text-right">Rating</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fresh.slice(0, 6).map((v, i) => (
                      <tr key={i} className="border-t border-line">
                        <td className="px-3 py-2 whitespace-nowrap">{v.date ? formatDate(v.date, { day: 'numeric', month: 'short', year: '2-digit' }) : v.year}</td>
                        <td className="px-3 py-2">
                          {v.title}
                          {v.venue && <span className="block text-xs text-muted">{v.venue}</span>}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold">{ratingLabel(v)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {fresh.length > 6 && <p className="mt-1 text-xs text-muted">…and {fresh.length - 6} more</p>}
            </div>
          )}
          {result.errors.length > 0 && (
            <div className="rounded-xl bg-surface-2 p-3 text-sm ring-1 ring-line">
              <p className="font-semibold">{plural(result.errors.length, 'row')} couldn’t be read:</p>
              <ul className="mt-1 list-disc pl-5 text-muted">
                {result.errors.slice(0, 8).map((r) => (
                  <li key={r}>{r}</li>
                ))}
                {result.errors.length > 8 && <li>…and {result.errors.length - 8} more</li>}
              </ul>
              <p className="mt-1 text-xs text-muted">Fix them in the spreadsheet and import again; rows already added are skipped.</p>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              className="btn-primary"
              disabled={!fresh.length}
              onClick={() => {
                const n = importVisits(result.visits)
                toast({ message: `Added ${plural(n, 'show')} to your diary 🎭` })
                onDone()
              }}
            >
              Add {plural(fresh.length, 'show')}
            </button>
            <button className="btn-ghost" onClick={() => setResult(null)}>
              Back
            </button>
          </div>
        </>
      )}
    </div>
  )
}

function ManageCard() {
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

function RenameRow({ name, count, dot, onRename, onRemove }: { name: string; count: number; dot?: string; onRename: (to: string) => void; onRemove?: () => void }) {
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
          <IconBtn label="Save"><Check className="h-4 w-4" /></IconBtn>
          <IconBtn label="Cancel" type="button" onClick={() => { setVal(name); setEditing(false) }}><X className="h-4 w-4" /></IconBtn>
        </form>
      ) : (
        <>
          {dot && <span className="h-2.5 w-2.5 rounded-full" style={{ background: dot }} />}
          <span className="min-w-0 flex-1 truncate">{name}</span>
          <span className="text-sm text-muted tabular-nums">{count}</span>
          <IconBtn label={`Rename ${name}`} type="button" onClick={() => setEditing(true)}><Pencil className="h-4 w-4" /></IconBtn>
          {onRemove && <IconBtn label={`Remove ${name}`} type="button" onClick={onRemove}><Trash2 className="h-4 w-4" /></IconBtn>}
        </>
      )}
    </li>
  )
}

function IconBtn({ label, children, type = 'submit', onClick }: { label: string; children: ReactNode; type?: 'submit' | 'button'; onClick?: () => void }) {
  return (
    <button type={type} onClick={onClick} aria-label={label} title={label} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-muted hover:bg-pink-50 hover:text-pink-600 dark:hover:bg-plum-700">
      {children}
    </button>
  )
}

function InstallCard() {
  return (
    <Card>
      <CardTitle icon={Smartphone}>Put it on your home screen</CardTitle>
      <ul className="space-y-2 text-sm text-muted">
        <li><b className="text-ink">iPhone (Safari):</b> tap Share, then “Add to Home Screen”.</li>
        <li><b className="text-ink">Android (Chrome):</b> tap ⋮, then “Install app”.</li>
      </ul>
      <p className="mt-2 text-sm text-muted">It opens full-screen like an app and works with no signal, handy for theatre basements.</p>
    </Card>
  )
}

function DangerCard() {
  const { visits, deleteAll } = useStore()
  const toast = useToast()
  const [confirm, setConfirm] = useState('')
  if (!visits.length) return null
  return (
    <Card className="ring-pink-200 dark:ring-pink-900">
      <CardTitle icon={Trash2}>Start over</CardTitle>
      <p className="text-sm text-muted">Deletes every show from this device{' '}(and from the cloud, if syncing). Export a backup first!</p>
      <div className="mt-3 flex gap-2">
        <input className="input" placeholder='Type "delete" to confirm' value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        <button
          className="btn-danger shrink-0"
          disabled={confirm.toLowerCase() !== 'delete'}
          onClick={() => {
            deleteAll()
            setConfirm('')
            toast({ message: 'Diary cleared' })
          }}
        >
          Delete all
        </button>
      </div>
      <p className="mt-4 text-center text-xs text-muted">
        <Link to="/">Emma’s Encore</Link> · See it. Save it. Score it. · made with 💗 for Emma
      </p>
    </Card>
  )
}

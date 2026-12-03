import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Palette, Cloud, Database, Download, Upload, Tags, Pencil, Check, X, Trash2, Smartphone, Sun, Moon, Monitor, RefreshCw, LogOut, Mail, Plus,
} from 'lucide-react'
import { useStore, type RenameKind } from '../lib/store'
import { Card, CardTitle, PageHeader, Segmented } from '../components/ui'
import { useToast } from '../components/Toast'
import { fromCSV, toCSV } from '../lib/csv'
import { byPerson, byShow, byVenue } from '../lib/stats'
import { categoryColour } from '../lib/categories'
import type { ThemePref, Visit, VisitInput } from '../lib/types'
import { plural, todayISO } from '../lib/format'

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

function SyncCard() {
  const { sync, settings, updateSettings } = useStore()
  const toast = useToast()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [setup, setSetup] = useState(false)
  const [url, setUrl] = useState(settings.supabaseUrl ?? '')
  const [key, setKey] = useState(settings.supabaseAnonKey ?? '')

  return (
    <Card>
      <div id="sync" className="scroll-mt-24" />
      <CardTitle icon={Cloud}>Cloud sync</CardTitle>
      {!sync.configured ? (
        <>
          <p className="text-sm text-muted">
            Your diary is saved on this device. Turn on cloud sync to back it up and use it on your phone and laptop. You’ll need a free Supabase project; the README explains the 5-minute setup.
          </p>
          {setup ? (
            <div className="mt-3 space-y-2">
              <input className="input" placeholder="Project URL (https://xxxx.supabase.co)" value={url} onChange={(e) => setUrl(e.target.value)} />
              <input className="input" placeholder="Anon public key" value={key} onChange={(e) => setKey(e.target.value)} />
              <button className="btn-primary" disabled={!url.trim() || !key.trim()} onClick={() => updateSettings({ supabaseUrl: url.trim(), supabaseAnonKey: key.trim() })}>
                Connect
              </button>
            </div>
          ) : (
            <button className="btn-ghost mt-3" onClick={() => setSetup(true)}>
              Set up cloud sync
            </button>
          )}
        </>
      ) : sync.email ? (
        <div className="space-y-3">
          <p className="text-sm">
            Signed in as <span className="font-semibold">{sync.email}</span>.{' '}
            <span className="text-muted">
              {sync.status === 'syncing' ? 'Syncing…' : sync.status === 'offline' ? 'Offline: changes will sync when you’re back online.' : sync.lastSync ? `Last synced ${new Date(sync.lastSync).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}.` : ''}
            </span>
          </p>
          {sync.error && <p className="rounded-xl bg-pink-50 p-3 text-sm text-pink-800 dark:bg-pink-900/40 dark:text-pink-100">Sync problem: {sync.error}</p>}
          <div className="flex flex-wrap gap-2">
            <button className="btn-ghost" onClick={() => sync.syncNow()}>
              <RefreshCw className={`h-4 w-4 ${sync.status === 'syncing' ? 'animate-spin' : ''}`} /> Sync now
            </button>
            <button className="btn-ghost" onClick={() => sync.signOut()}>
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </div>
      ) : sent ? (
        <p className="rounded-2xl bg-pink-50 p-4 text-sm dark:bg-pink-900/30">
          <Mail className="mr-1 inline h-4 w-4 text-pink-500" /> Check <span className="font-semibold">{email}</span> for a magic link. Open it on this device to sign in.
        </p>
      ) : (
        <form
          className="space-y-2"
          onSubmit={async (e) => {
            e.preventDefault()
            setBusy(true)
            try {
              await sync.signIn(email.trim())
              setSent(true)
            } catch (err) {
              toast({ message: err instanceof Error ? err.message : 'Couldn’t send the link' })
            } finally {
              setBusy(false)
            }
          }}
        >
          <p className="text-sm text-muted">Sign in with a magic link: no password needed. Your existing diary will be merged into your account.</p>
          <div className="flex gap-2">
            <input type="email" required className="input" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            <button className="btn-primary shrink-0" disabled={busy}>
              Send link
            </button>
          </div>
        </form>
      )}
      {sync.configured && !import.meta.env.VITE_SUPABASE_URL && (
        <button className="mt-3 text-xs text-muted underline" onClick={() => updateSettings({ supabaseUrl: '', supabaseAnonKey: '' })}>
          Disconnect this Supabase project
        </button>
      )}
    </Card>
  )
}

function DataCard() {
  const { visits, importVisits } = useStore()
  const toast = useToast()
  const fileRef = useRef<HTMLInputElement>(null)
  const [report, setReport] = useState<string[] | null>(null)

  const onFile = async (file: File) => {
    const text = await file.text()
    let inputs: VisitInput[] = []
    let errors: string[] = []
    if (file.name.endsWith('.json') || text.trimStart().startsWith('{') || text.trimStart().startsWith('[')) {
      try {
        const parsed = JSON.parse(text)
        const arr: Partial<Visit>[] = Array.isArray(parsed) ? parsed : parsed.visits
        inputs = arr
          .filter((v) => !v.deleted && v.title && v.venue && v.date && v.rating)
          .map(({ id: _id, createdAt: _c, updatedAt: _u, deleted: _d, ...rest }): VisitInput => ({
            ...{ time: null, pricePaid: null, priceRetail: null, seat: '', people: [], notes: '', favourite: false, tenPlus: false, category: 'Theatre' },
            ...(rest as VisitInput),
          }))
      } catch {
        errors = ['That file isn’t valid JSON.']
      }
    } else {
      ;({ visits: inputs, errors } = fromCSV(text))
    }
    const added = inputs.length ? importVisits(inputs) : 0
    const skipped = inputs.length - added
    toast({ message: `Imported ${plural(added, 'show')}${skipped ? ` (${skipped} already in your diary)` : ''}` })
    setReport(errors.length ? errors : null)
  }

  return (
    <Card>
      <div id="data" className="scroll-mt-24" />
      <CardTitle icon={Database}>Your data</CardTitle>
      <p className="mb-3 text-sm text-muted">
        {plural(visits.length, 'show')} in your diary. Export a copy whenever you like; it’s yours.
      </p>
      <div className="flex flex-wrap gap-2">
        <button className="btn-ghost" disabled={!visits.length} onClick={() => download(`scores-at-the-doors-${todayISO()}.csv`, toCSV([...visits].reverse()), 'text/csv')}>
          <Download className="h-4 w-4" /> Export CSV
        </button>
        <button className="btn-ghost" disabled={!visits.length} onClick={() => download(`scores-at-the-doors-backup-${todayISO()}.json`, JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), visits }, null, 2), 'application/json')}>
          <Download className="h-4 w-4" /> Backup (JSON)
        </button>
        <button className="btn-primary" onClick={() => fileRef.current?.click()}>
          <Upload className="h-4 w-4" /> Import CSV / JSON
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".csv,.json,text/csv,application/json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) onFile(f)
            e.target.value = ''
          }}
        />
      </div>
      <details className="mt-3 text-sm text-muted">
        <summary className="cursor-pointer font-semibold">Importing from a spreadsheet</summary>
        <p className="mt-2">
          Save your sheet as CSV with a header row. Needed columns: <b>date</b>, <b>title</b> (or show), <b>venue</b> (or theatre) and <b>rating</b> (1–10 or 10+). Optional: category, time,
          price paid, retail price, seat, with (names separated by ; ), notes, favourite. Dates can be 2026-03-14 or 14/03/2026. Shows already in your diary (same date, title and venue) are skipped.
        </p>
      </details>
      {report && (
        <div className="mt-3 rounded-2xl bg-pink-50 p-3 text-sm dark:bg-pink-900/30">
          <p className="font-semibold">Some rows were skipped:</p>
          <ul className="mt-1 list-disc pl-5">
            {report.slice(0, 10).map((r) => (
              <li key={r}>{r}</li>
            ))}
            {report.length > 10 && <li>…and {report.length - 10} more</li>}
          </ul>
        </div>
      )}
    </Card>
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
        <Link to="/">Scores at the Doors</Link> · made with 💗 for Emma
      </p>
    </Card>
  )
}

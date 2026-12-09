import { useMemo, useState } from 'react'
import { Database, Download, Upload, Wand2 } from 'lucide-react'
import { useStore } from '../../lib/store'
import { Card, CardTitle } from '../../components/ui'
import { useToast } from '../../components/Toast'
import { toCSV } from '../../lib/csv'
import { fillAllMissing } from '../../lib/catalogue'
import { plural, todayISO } from '../../lib/format'
import { ImportPanel } from './ImportPanel'
import { downloadFile } from '../../lib/download'

export function DataCard() {
  const { visits, updateVisit } = useStore()
  const toast = useToast()
  const [importing, setImporting] = useState(false)
  const gaps = useMemo(() => fillAllMissing(visits), [visits])

  return (
    <Card>
      <div id="data" className="scroll-mt-24" />
      <CardTitle icon={Database}>Your data</CardTitle>
      <p className="mb-3 text-sm text-muted">{plural(visits.length, 'show')} in your diary. Export a copy whenever you like; it’s yours.</p>
      <div className="flex flex-wrap gap-2">
        <button
          className="btn-ghost"
          disabled={!visits.length}
          onClick={() => downloadFile(`emmas-encore-${todayISO()}.csv`, toCSV([...visits].reverse()), 'text/csv')}
        >
          <Download className="h-4 w-4" /> Export CSV
        </button>
        <button
          className="btn-ghost"
          disabled={!visits.length}
          onClick={() =>
            downloadFile(
              `emmas-encore-backup-${todayISO()}.json`,
              JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), visits }, null, 2),
              'application/json',
            )
          }
        >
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

/**
 * Emma's Encore: Google Sheet sync.
 *
 * @OnlyCurrentDoc  Limits the permission Google asks for to this one spreadsheet, not all of them.
 *
 * Paste this whole file into the sheet's Apps Script editor (Extensions → Apps Script), then follow
 * "Setting up the Google Sheet" in the README. In short:
 *   1. Run `setup` once from the editor and allow access.
 *   2. Reload the sheet and choose Encore → Set sync password….
 *   3. Deploy → New deployment → Web app, execute as Me, access Anyone. The URL it gives is the sync link.
 *
 * How two-way editing works:
 *   - The "Shows" tab has one row per show. The app and the sheet can both change it.
 *   - A hidden "_sync" tab remembers every show as it was after the last sync. When the app syncs, any row
 *     that no longer matches that snapshot was edited in the sheet, and any show missing from "Shows" was
 *     deleted there.
 *   - When both sides changed the same show, the newer change wins. Editing a row in the sheet stamps its
 *     "Last changed" cell, so the sheet's edit time is known.
 *   - Rows are only written when something changed, and never re-sorted, so a sync won't disturb typing.
 *     Encore → Sort by date tidies the order whenever she likes.
 */

var SHOWS = 'Shows'
var META = '_sync'
var PASSWORD_KEY = 'PASSWORD'

var COLUMNS = [
  { key: 'date', header: 'Date', width: 105, format: 'd mmm yyyy' },
  { key: 'year', header: 'Year', width: 60, format: '0' },
  { key: 'title', header: 'Show', width: 240, format: '@' },
  { key: 'status', header: 'Status', width: 95, format: '@' },
  { key: 'venue', header: 'Venue', width: 200, format: '@' },
  { key: 'category', header: 'Category', width: 100, format: '@' },
  { key: 'format', header: 'Format', width: 100, format: '@' },
  { key: 'rating', header: 'Rating', width: 70, format: '@' },
  { key: 'favourite', header: 'Favourite', width: 80 },
  { key: 'people', header: 'With', width: 170, format: '@' },
  { key: 'pricePaid', header: 'Paid (£)', width: 80, format: '£#,##0.00' },
  { key: 'priceRetail', header: 'Face value (£)', width: 105, format: '£#,##0.00' },
  { key: 'seat', header: 'Seat', width: 90, format: '@' },
  { key: 'time', header: 'Time', width: 90, format: '@' },
  { key: 'ticketSource', header: 'Ticket', width: 100, format: '@' },
  { key: 'tags', header: 'Tags', width: 150, format: '@' },
  { key: 'notes', header: 'Notes', width: 320, format: '@' },
  { key: 'updatedAt', header: 'Last changed', width: 140, format: 'd mmm yyyy h:mm' },
  { key: 'seq', header: 'Order', width: 60, format: '0', hidden: true },
  { key: 'id', header: 'ID', width: 120, format: '@', hidden: true },
]

/** Fields that live in the sheet. Everything else about a show (createdAt…) is kept in "_sync". */
var FIELDS = ['date', 'year', 'title', 'status', 'venue', 'category', 'format', 'rating', 'favourite', 'people', 'pricePaid', 'priceRetail', 'seat', 'time', 'ticketSource', 'tags', 'notes', 'seq']

var CATEGORIES = ['Theatre', 'Comedy', 'Music', 'Dance', 'Opera', 'Other']
var FORMATS = ['Musical', 'Play', 'Panto', 'Immersive', 'Cabaret', 'Improv', 'Stand-up', 'Comedy night', 'Sketch', 'Live podcast', 'Gig', 'Festival', 'Orchestral', 'Jazz', 'Ballet', 'Contemporary', 'Opera']
var TICKET_SOURCES = ['Full price', 'Rush', 'Lottery', 'TodayTix', 'Day seat', 'Discount', 'Members', 'Comp', 'Resale']
/** Status as stored in the app → as shown in the sheet. A blank status cell means Seen. */
var STATUS_LABELS = { seen: 'Seen', booked: 'Coming up', wishlist: 'Wishlist' }
var RATINGS = ['10+', '10', '9.5', '9', '8.5', '8', '7.5', '7', '6.5', '6', '5.5', '5', '4.5', '4', '3.5', '3', '2.5', '2', '1.5', '1']

// ─── Web app ────────────────────────────────────────────────────────────────

function doGet() {
  return json_({ ok: true, app: 'emmas-encore', message: "Emma's Encore sync is running. Open the app to use it." })
}

function doPost(e) {
  var out
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}')
    var password = PropertiesService.getScriptProperties().getProperty(PASSWORD_KEY)
    if (!password) {
      out = { ok: false, code: 'no-password', error: 'No sync password has been set yet. In the Google Sheet, choose Encore → Set sync password….' }
    } else if (String(body.password || '') !== password) {
      Utilities.sleep(1500) // slow down guessing
      out = { ok: false, code: 'bad-password', error: 'That password isn’t right.' }
    } else {
      out = sync_(Array.isArray(body.visits) ? body.visits : [])
    }
  } catch (err) {
    out = { ok: false, code: 'error', error: String((err && err.message) || err) }
  }
  return json_(out)
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON)
}

function sync_(clientVisits) {
  var lock = LockService.getScriptLock()
  lock.waitLock(30000)
  try {
    var ss = SpreadsheetApp.getActive()
    var tz = ss.getSpreadsheetTimeZone()
    var sh = ensureShows_(ss)
    var meta = ensureMeta_(ss)
    var cols = headerMap(sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0])
    if (cols.id < 0 || cols.title < 0)
      throw new Error('The sheet is missing its “' + (cols.id < 0 ? 'ID' : 'Show') + '” column. In the sheet, choose Encore → Set up / repair sheet.')
    var env = {
      now: new Date().toISOString(),
      newId: function () { return Utilities.getUuid() },
      fmtDate: function (d) { return Utilities.formatDate(d, tz, 'yyyy-MM-dd') },
    }

    var width = sh.getLastColumn()
    var last = lastDataRow_(sh, cols)
    var raw = last >= 2 ? sh.getRange(2, 1, last - 1, width).getValues() : []
    var rows = raw.map(function (values, i) { return readRow(values, cols, env, i + 2) })

    var metaLast = meta.getLastRow()
    var metaRows = metaLast >= 2 ? meta.getRange(2, 1, metaLast - 1, 4).getValues() : []
    var known = metaRows.filter(function (r) { return r[0] && r[3] }).map(function (r) { return JSON.parse(r[3]) })

    var plan = syncCore(rows, known, clientVisits.filter(validVisit), env)

    // Rewrite changed rows in place (only the columns this script owns, so her own extra columns are left alone).
    plan.rowWrites.forEach(function (w) {
      var values = raw[w.rowNum - 2].slice()
      visitToCells(w.visit, cols, values)
      writeOwnedCells_(sh, w.rowNum, values, cols)
    })
    if (plan.appends.length) {
      var start = last + 1
      var need = start + plan.appends.length - 1 - sh.getMaxRows()
      if (need > 0) sh.insertRowsAfter(sh.getMaxRows(), need)
      var block = plan.appends.map(function (v) {
        var values = []
        for (var i = 0; i < width; i++) values.push('')
        return visitToCells(v, cols, values)
      })
      sh.getRange(start, 1, block.length, width).setValues(block)
    }
    plan.deletes.sort(function (a, b) { return b - a }).forEach(function (r) { sh.deleteRow(r) })

    // Snapshot for next time.
    if (metaLast >= 2) meta.getRange(2, 1, metaLast - 1, 4).clearContent()
    if (plan.visits.length)
      meta.getRange(2, 1, plan.visits.length, 4).setValues(plan.visits.map(function (v) { return [v.id, v.updatedAt, v.deleted ? 'yes' : '', JSON.stringify(v)] }))
    SpreadsheetApp.flush()

    return { ok: true, visits: plan.visits, sheetUrl: ss.getUrl(), changes: { sheetRows: plan.rowWrites.length, added: plan.appends.length, removed: plan.deletes.length } }
  } finally {
    lock.releaseLock()
  }
}

/** The last row with a show name or ID. (Checkboxes and formatting make getLastRow() run past the real data.) */
function lastDataRow_(sh, cols) {
  var last = sh.getLastRow()
  if (last < 2) return 1
  var t = sh.getRange(2, cols.title + 1, last - 1, 1).getValues()
  var d = sh.getRange(2, cols.id + 1, last - 1, 1).getValues()
  for (var i = last - 2; i >= 0; i--) if (String(t[i][0]).trim() || String(d[i][0]).trim()) return i + 2
  return 1
}

/** Writes the owned columns of one row, one call per contiguous run of owned columns. */
function writeOwnedCells_(sh, rowNum, values, cols) {
  var owned = COLUMNS.map(function (c) { return cols[c.key] }).filter(function (i) { return i >= 0 }).sort(function (a, b) { return a - b })
  var i = 0
  while (i < owned.length) {
    var j = i
    while (j + 1 < owned.length && owned[j + 1] === owned[j] + 1) j++
    sh.getRange(rowNum, owned[i] + 1, 1, owned[j] - owned[i] + 1).setValues([values.slice(owned[i], owned[j] + 1)])
    i = j + 1
  }
}

function validVisit(v) {
  return v && typeof v.id === 'string' && v.id && typeof v.updatedAt === 'string' && typeof v.title === 'string'
}

// ─── Sync logic (no Google services; tested in src/lib/appsScript.test.ts) ──

/**
 * rows: the Shows tab, read with readRow. known: the snapshot from the last sync. client: the app's visits.
 * Returns the merged visits and the changes to make to the sheet.
 */
function syncCore(rows, known, client, env) {
  var server = {}
  known.forEach(function (v) { server[v.id] = v })
  var seen = {}
  var rowById = {}
  var rowWrites = []

  rows.forEach(function (row) {
    if (!row.fields.title) return // blank or half-typed row: ignore for now
    var id = row.id
    var fresh = !id || seen[id] // no ID yet, or a copied row (e.g. pasted to log a second visit)
    if (fresh) id = env.newId()
    seen[id] = true
    var base = fresh ? null : server[id]
    var visit
    if (base && !base.deleted && sameFields(fieldsOf(base), row.fields)) {
      visit = base
    } else {
      // New in the sheet, edited in the sheet, or brought back after a delete.
      var stamp = !fresh && row.stamp && (!base || row.stamp > base.updatedAt) ? row.stamp : env.now
      visit = applyFields(base || { id: id, createdAt: env.now }, row.fields, env)
      visit.id = id
      visit.updatedAt = stamp
      visit.deleted = false
      server[id] = visit
    }
    rowById[id] = { row: row, fresh: fresh }
  })

  // Shows the sheet had last time but doesn't now were deleted in the sheet.
  Object.keys(server).forEach(function (id) {
    var v = server[id]
    if (!v.deleted && !seen[id]) server[id] = assign({}, v, { deleted: true, updatedAt: env.now })
  })

  var merged = mergeVisits(objectValues(server), client)

  var appends = []
  var deletes = []
  merged.forEach(function (v) {
    var at = rowById[v.id]
    if (v.deleted) {
      if (at) deletes.push(at.row.rowNum)
    } else if (at) {
      if (at.fresh || at.row.id !== v.id || !sameFields(fieldsOf(v), at.row.fields) || !sameMoment(at.row.stamp, v.updatedAt))
        rowWrites.push({ rowNum: at.row.rowNum, visit: v })
    } else {
      appends.push(v)
    }
  })
  appends.sort(function (a, b) {
    return (a.year - b.year) || String(a.date || '').localeCompare(String(b.date || '')) || ((a.seq || 0) - (b.seq || 0))
  })
  return { visits: merged, rowWrites: rowWrites, appends: appends, deletes: deletes }
}

function mergeVisits(a, b) {
  var m = {}
  a.concat(b).forEach(function (v) {
    var cur = m[v.id]
    if (!cur || v.updatedAt > cur.updatedAt) m[v.id] = v
  })
  return objectValues(m)
}

/** Header row → { key: column index or -1 }, matching header text without regard to case. */
function headerMap(header) {
  var norm = header.map(function (h) { return String(h).trim().toLowerCase() })
  var cols = {}
  COLUMNS.forEach(function (c) { cols[c.key] = norm.indexOf(c.header.toLowerCase()) })
  return cols
}

/** One sheet row → { rowNum, id, stamp, fields }. Columns that are missing read as blank. */
function readRow(values, cols, env, rowNum) {
  var get = function (key) { return cols[key] >= 0 ? values[cols[key]] : '' }
  var fields = {}
  FIELDS.forEach(function (k) { fields[k] = cellToField(k, get(k), env) })
  if (fields.date) fields.year = Number(fields.date.slice(0, 4))
  return { rowNum: rowNum, id: String(get('id') || '').trim(), stamp: toIso(get('updatedAt')), fields: fields }
}

/** The sheet's view of a show, normalised so the app's copy and the sheet's copy compare equal. */
function fieldsOf(v) {
  return {
    date: v.date || '',
    year: v.year || (v.date ? Number(String(v.date).slice(0, 4)) : ''),
    title: str(v.title),
    status: v.status === 'booked' || v.status === 'wishlist' ? v.status : 'seen',
    venue: str(v.venue),
    category: str(v.category),
    format: str(v.format),
    rating: v.tenPlus ? '10+' : v.rating === null || v.rating === undefined ? '' : String(v.rating),
    favourite: !!v.favourite,
    people: (v.people || []).map(str).filter(Boolean).join(', '),
    pricePaid: num(v.pricePaid),
    priceRetail: num(v.priceRetail),
    seat: str(v.seat),
    time: v.time || '',
    ticketSource: str(v.ticketSource),
    tags: (v.tags || []).map(str).filter(Boolean).join(', '),
    notes: str(v.notes),
    seq: typeof v.seq === 'number' ? v.seq : '',
  }
}

function sameFields(a, b) {
  for (var i = 0; i < FIELDS.length; i++) if (a[FIELDS[i]] !== b[FIELDS[i]]) return false
  return true
}

/** Sheets keeps times to about a millisecond, so compare to the second. */
function sameMoment(a, b) {
  if (!a || !b) return a === b
  return Math.abs(new Date(a).getTime() - new Date(b).getTime()) < 1000
}

function applyFields(base, f, env) {
  var v = assign({}, base)
  v.title = f.title
  v.venue = f.venue
  v.category = f.category || 'Other'
  v.date = f.date || null
  v.year = f.date ? Number(f.date.slice(0, 4)) : f.year || base.year || Number(env.now.slice(0, 4))
  v.time = f.time || null
  v.tenPlus = f.rating === '10+'
  v.rating = f.rating === '' ? null : v.tenPlus ? 10 : Number(f.rating)
  v.favourite = f.favourite
  v.people = f.people ? f.people.split(', ') : []
  v.pricePaid = f.pricePaid === '' ? null : f.pricePaid
  v.priceRetail = f.priceRetail === '' ? null : f.priceRetail
  v.seat = f.seat
  v.notes = f.notes
  if (f.status !== 'seen' || base.status) v.status = f.status
  setOptional(v, 'format', f.format)
  setOptional(v, 'ticketSource', f.ticketSource)
  if (f.tags) v.tags = f.tags.split(', ')
  else if (v.tags) v.tags = []
  if (f.seq === '') delete v.seq
  else v.seq = f.seq
  return v
}

/** Optional text fields the app may leave out: only set them when there's something to say (or to clear). */
function setOptional(v, key, val) {
  if (val || v[key]) v[key] = val
}

/** Fills `values` (a whole row) with the show, leaving columns the script doesn't own untouched. */
function visitToCells(v, cols, values) {
  var f = fieldsOf(v)
  var set = function (key, val) { if (cols[key] >= 0) values[cols[key]] = val }
  FIELDS.forEach(function (k) { set(k, k === 'status' ? STATUS_LABELS[f[k]] : f[k]) })
  set('id', v.id)
  set('updatedAt', v.updatedAt ? new Date(v.updatedAt) : '')
  return values
}

function cellToField(key, v, env) {
  if (v === null || v === undefined) v = ''
  switch (key) {
    case 'date': return parseDate(v, env)
    case 'year': {
      var y = typeof v === 'number' ? v : parseInt(String(v), 10)
      return y >= 1900 && y <= 2200 ? Math.round(y) : ''
    }
    case 'rating': return parseRating(v)
    case 'favourite': return v === true || /^(y|yes|true|x|✓|✔|♥|❤|1)$/i.test(String(v).trim())
    case 'people':
    case 'tags': return String(v).split(/[,;]/).map(str).filter(Boolean).join(', ')
    case 'status': {
      var st = String(v).trim().toLowerCase()
      return /^(coming|booked|upcoming)/.test(st) ? 'booked' : /^wish/.test(st) ? 'wishlist' : 'seen'
    }
    case 'pricePaid':
    case 'priceRetail': return parseMoney(v)
    case 'time': {
      var t = String(v).trim().toLowerCase()
      return /^mat/.test(t) ? 'matinee' : /^(eve|night)/.test(t) ? 'evening' : ''
    }
    case 'seq': return typeof v === 'number' ? v : v === '' ? '' : isNaN(Number(v)) ? '' : Number(v)
    default: return v instanceof Date ? env.fmtDate(v) : str(v)
  }
}

function parseDate(v, env) {
  if (v instanceof Date) return isNaN(v.getTime()) ? '' : env.fmtDate(v)
  var s = String(v).trim()
  var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s)
  if (m) return ymd(+m[1], +m[2], +m[3])
  m = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2}|\d{4})$/.exec(s) // UK order: day/month/year
  if (m) return ymd(m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[2], +m[1])
  return ''
}

function ymd(y, mo, d) {
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return ''
  return y + '-' + (mo < 10 ? '0' : '') + mo + '-' + (d < 10 ? '0' : '') + d
}

function parseRating(v) {
  var s = String(v).trim().replace('½', '.5').replace(',', '.')
  if (!s) return ''
  if (/^10\s*\+$/.test(s)) return '10+'
  var n = parseFloat(s.split('/')[0])
  if (isNaN(n)) return ''
  if (n > 10) return '10+'
  n = Math.min(10, Math.max(1, Math.round(n * 2) / 2))
  return String(n)
}

function parseMoney(v) {
  if (typeof v === 'number') return Math.round(v * 100) / 100
  var s = String(v).replace(/[^0-9.,]/g, '').replace(',', '.')
  if (!s) return ''
  var n = parseFloat(s)
  return isNaN(n) ? '' : Math.round(n * 100) / 100
}

function toIso(v) {
  if (v instanceof Date) return isNaN(v.getTime()) ? '' : v.toISOString()
  if (!v) return ''
  var d = new Date(String(v))
  return isNaN(d.getTime()) ? '' : d.toISOString()
}

function str(v) { return v === null || v === undefined ? '' : String(v).trim() }
function num(v) { return typeof v === 'number' ? Math.round(v * 100) / 100 : '' }
function objectValues(o) { return Object.keys(o).map(function (k) { return o[k] }) }
function assign(t) {
  for (var i = 1; i < arguments.length; i++) for (var k in arguments[i]) t[k] = arguments[i][k]
  return t
}

// ─── Sheet set-up and menu ──────────────────────────────────────────────────

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Encore')
    .addItem('Sort by date (newest first)', 'sortByDate')
    .addItem('Set sync password…', 'setPassword')
    .addSeparator()
    .addItem('Set up / repair sheet', 'setup')
    .addToUi()
}

/** Stamps "Last changed" on rows edited by hand, so the newer of a sheet edit and an app edit wins. */
function onEdit(e) {
  var sh = e.range.getSheet()
  if (sh.getName() !== SHOWS) return
  var cols = headerMap(sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0])
  var c = cols.updatedAt
  if (c < 0) return
  if (e.range.getNumColumns() === 1 && e.range.getColumn() === c + 1) return
  var r0 = Math.max(2, e.range.getRow())
  var n = e.range.getLastRow() - r0 + 1
  if (n <= 0) return
  var now = new Date()
  var stamps = []
  for (var i = 0; i < n; i++) stamps.push([now])
  sh.getRange(r0, c + 1, n, 1).setValues(stamps)
}

/** Creates or repairs the Shows and _sync tabs. Safe to run again. */
function setup() {
  var ss = SpreadsheetApp.getActive()
  if (!ss.getSheetByName(SHOWS)) {
    ss.setSpreadsheetLocale('en_GB')
    ss.setSpreadsheetTimeZone('Europe/London')
  }
  ensureShows_(ss)
  ensureMeta_(ss)
  try {
    if (!PropertiesService.getScriptProperties().getProperty(PASSWORD_KEY)) setPassword()
  } catch (err) {
    // Run from the script editor: there's no sheet window to ask in. Use Encore → Set sync password… instead.
  }
}

function setPassword() {
  var ui = SpreadsheetApp.getUi()
  var r = ui.prompt('Sync password', 'Choose the password the Emma’s Encore app will ask for. A short phrase is easiest to remember (at least 8 characters).', ui.ButtonSet.OK_CANCEL)
  if (r.getSelectedButton() !== ui.Button.OK) return
  var pw = r.getResponseText().trim()
  if (pw.length < 8) return ui.alert('Please use at least 8 characters.')
  PropertiesService.getScriptProperties().setProperty(PASSWORD_KEY, pw)
  ui.alert('Password saved. Each device will ask for it once.')
}

function sortByDate() {
  var sh = SpreadsheetApp.getActive().getSheetByName(SHOWS)
  if (!sh) return
  var cols = headerMap(sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0])
  if (cols.title < 0 || cols.id < 0) return
  var last = lastDataRow_(sh, cols)
  if (last < 3) return
  var order = ['year', 'date', 'seq'].filter(function (k) { return cols[k] >= 0 }).map(function (k) { return { column: cols[k] + 1, ascending: false } })
  sh.getRange(2, 1, last - 1, sh.getLastColumn()).sort(order)
}

function ensureShows_(ss) {
  var sh = ss.getSheetByName(SHOWS)
  if (!sh) {
    var first = ss.getSheets()[0]
    sh = first.getLastRow() === 0 && first.getName() !== META ? first.setName(SHOWS) : ss.insertSheet(SHOWS, 0)
  }
  var width = Math.max(1, sh.getLastColumn())
  var header = sh.getRange(1, 1, 1, width).getValues()[0]
  var cols = headerMap(header)
  if (sh.getLastColumn() === 0) header = []
  // Add any missing columns at the end (or all of them on a fresh sheet).
  var missing = COLUMNS.filter(function (c) { return cols[c.key] < 0 })
  if (missing.length) {
    var start = header.filter(function (h) { return String(h).trim() }).length ? sh.getLastColumn() + 1 : 1
    if (start + missing.length - 1 > sh.getMaxColumns()) sh.insertColumnsAfter(sh.getMaxColumns(), start + missing.length - 1 - sh.getMaxColumns())
    sh.getRange(1, start, 1, missing.length).setValues([missing.map(function (c) { return c.header })])
    cols = headerMap(sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0])
    styleShows_(sh, cols)
  }
  return sh
}

function styleShows_(sh, cols) {
  var rows = sh.getMaxRows() - 1
  sh.setFrozenRows(1)
  sh.getRange(1, 1, 1, sh.getLastColumn()).setFontWeight('bold').setBackground('#FCE4EC')
  COLUMNS.forEach(function (c) {
    var i = cols[c.key]
    if (i < 0) return
    var range = sh.getRange(2, i + 1, rows, 1)
    if (c.format) range.setNumberFormat(c.format)
    sh.setColumnWidth(i + 1, c.width)
    if (c.hidden) sh.hideColumns(i + 1)
  })
  var dv = function (key, rule) { if (cols[key] >= 0) sh.getRange(2, cols[key] + 1, rows, 1).setDataValidation(rule) }
  dv('rating', SpreadsheetApp.newDataValidation().requireValueInList(RATINGS, true).setAllowInvalid(true).build())
  dv('category', SpreadsheetApp.newDataValidation().requireValueInList(CATEGORIES, true).setAllowInvalid(true).build())
  dv('status', SpreadsheetApp.newDataValidation().requireValueInList(['Seen', 'Coming up', 'Wishlist'], true).setAllowInvalid(true).build())
  dv('format', SpreadsheetApp.newDataValidation().requireValueInList(FORMATS, true).setAllowInvalid(true).build())
  dv('ticketSource', SpreadsheetApp.newDataValidation().requireValueInList(TICKET_SOURCES, true).setAllowInvalid(true).build())
  dv('time', SpreadsheetApp.newDataValidation().requireValueInList(['matinee', 'evening'], true).setAllowInvalid(true).build())
  dv('date', SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(true).build())
  dv('favourite', SpreadsheetApp.newDataValidation().requireCheckbox().build())
  if (cols.notes >= 0) sh.getRange(2, cols.notes + 1, rows, 1).setWrap(true)
}

function ensureMeta_(ss) {
  var meta = ss.getSheetByName(META)
  if (!meta) {
    meta = ss.insertSheet(META)
    meta.getRange(1, 1, 1, 4).setValues([['id', 'updatedAt', 'deleted', 'json']]).setFontWeight('bold')
    meta.getRange('A:D').setNumberFormat('@')
    meta.hideSheet()
    ss.setActiveSheet(ss.getSheetByName(SHOWS) || ss.getSheets()[0])
  }
  return meta
}

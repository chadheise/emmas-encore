/**
 * Emma's Encore: Google Sheet sync.
 *
 * @OnlyCurrentDoc  Limits the permission Google asks for to this one spreadsheet, not all of them.
 *
 * Paste this whole file into the sheet's Apps Script editor (Extensions → Apps Script), replacing what's there.
 * docs/google-sheet-setup.md has the full steps. In short, the first time:
 *   1. Run `setup` once from the editor and allow access.
 *   2. Reload the sheet and choose Encore → Set sync password….
 *   3. Deploy → New deployment → Web app, execute as Me, access Anyone. The URL it gives is the sync link.
 * After changing this file later: Deploy → Manage deployments → edit (pencil) → Version: New version → Deploy.
 * That keeps the same sync link. (A *new deployment* would give a new link, and every device would need it.)
 *
 * How two-way editing works:
 *   - The "Shows" tab has one row per show, and a column for everything the app records about it.
 *     The app and the sheet can both change it.
 *   - The "Settings" tab holds her name, her categories and her yearly goals. Also editable on both sides.
 *   - A hidden "_sync" tab remembers every show as it was after the last sync. When the app syncs, any row
 *     that no longer matches that snapshot was edited in the sheet, and any show missing from "Shows" was
 *     deleted there.
 *   - When both sides changed the same show, the newer change wins. Editing a row in the sheet stamps its
 *     "Last changed" cell, so the sheet's edit time is known.
 *   - Rows are only written when something changed, and never re-sorted, so a sync won't disturb typing.
 *     Encore → Sort by date tidies the order whenever she likes.
 *
 * Adding a field: add one line to COLUMNS below (and the field to the app). The sync adds the new column to the
 * sheet by itself and fills it in from the app the first time, so nothing already saved is lost.
 */

var SHOWS = 'Shows'
var SETTINGS = 'Settings'
var META = '_sync'
var PASSWORD_KEY = 'PASSWORD'

var CATEGORIES = ['Theatre', 'Comedy', 'Music', 'Dance', 'Opera', 'Other']
var FORMATS = ['Musical', 'Play', 'Panto', 'Immersive', 'Cabaret', 'Improv', 'Stand-up', 'Comedy night', 'Sketch', 'Live podcast', 'Gig', 'Festival', 'Orchestral', 'Jazz', 'Ballet', 'Contemporary', 'Opera']
var TICKET_SOURCES = ['Full price', 'Rush', 'Lottery', 'TodayTix', 'Day seat', 'Discount', 'Members', 'Comp', 'Resale']
/** Status as stored in the app → as shown in the sheet. A blank status cell means Seen. */
var STATUS_LABELS = { seen: 'Seen', booked: 'Coming up', wishlist: 'Wishlist' }
var RATINGS = ['10+', '10', '9.5', '9', '8.5', '8', '7.5', '7', '6.5', '6', '5.5', '5', '4.5', '4', '3.5', '3', '2.5', '2', '1.5', '1']

/**
 * The Shows tab, one entry per column. Columns are found by their heading (any order, any case), so she can move
 * them around or add her own columns; the sync leaves columns it doesn't know alone.
 *   key:      the field in the app. "subScores.story" means the `story` part of `subScores`.
 *   type:     how the cell is read and written (see TYPES).
 *   optional: the app leaves the field out when it's empty, so only set it when there's something to say.
 *   list:     choices offered in the cell (anything else is still allowed).
 * Renaming a heading here breaks existing sheets, whose column still has the old heading.
 */
var COLUMNS = [
  { key: 'date', header: 'Date', type: 'date', width: 105, format: 'd mmm yyyy' },
  { key: 'year', header: 'Year', type: 'year', width: 60, format: '0' },
  { key: 'title', header: 'Show', type: 'text', width: 240, format: '@' },
  { key: 'status', header: 'Status', type: 'status', optional: true, width: 95, format: '@', list: ['Seen', 'Coming up', 'Wishlist'] },
  { key: 'venue', header: 'Venue', type: 'text', width: 200, format: '@' },
  { key: 'category', header: 'Category', type: 'text', width: 100, format: '@', list: CATEGORIES, fallback: 'Other' },
  { key: 'format', header: 'Format', type: 'text', optional: true, width: 100, format: '@', list: FORMATS },
  { key: 'rating', header: 'Rating', type: 'rating', width: 70, format: '@', list: RATINGS },
  { key: 'favourite', header: 'Favourite', type: 'bool', width: 80 },
  { key: 'people', header: 'With', type: 'list', width: 170, format: '@' },
  { key: 'pricePaid', header: 'Paid (£)', type: 'money', width: 80, format: '£#,##0.00' },
  { key: 'priceRetail', header: 'Face value (£)', type: 'money', width: 105, format: '£#,##0.00' },
  { key: 'seat', header: 'Seat', type: 'text', width: 90, format: '@' },
  { key: 'time', header: 'Time', type: 'time', width: 90, format: '@', list: ['matinee', 'evening'] },
  { key: 'ticketSource', header: 'Ticket', type: 'text', optional: true, width: 100, format: '@', list: TICKET_SOURCES },
  { key: 'tags', header: 'Tags', type: 'list', optional: true, width: 150, format: '@' },
  { key: 'notes', header: 'Notes', type: 'text', width: 320, format: '@', wrap: true },
  { key: 'closingDate', header: 'Closes', type: 'date', optional: true, width: 105, format: 'd mmm yyyy' },
  { key: 'origin', header: 'Origin', type: 'list', optional: true, width: 150, format: '@' },
  { key: 'cast', header: 'Cast', type: 'text', optional: true, width: 200, format: '@' },
  { key: 'understudy', header: 'Understudy on', type: 'bool', optional: true, width: 110 },
  { key: 'performer', header: 'Performer', type: 'text', optional: true, width: 150, format: '@' },
  { key: 'tour', header: 'Tour', type: 'text', optional: true, width: 150, format: '@' },
  { key: 'support', header: 'Support', type: 'text', optional: true, width: 120, format: '@' },
  { key: 'setlist', header: 'Setlist', type: 'text', optional: true, width: 200, format: '@', wrap: true },
  { key: 'wip', header: 'Work in progress', type: 'bool', optional: true, width: 120 },
  { key: 'recorded', header: 'Screening', type: 'bool', optional: true, width: 90 },
  { key: 'runtime', header: 'Running time (mins)', type: 'number', optional: true, width: 130, format: '0' },
  { key: 'subScores.story', header: 'Story score', type: 'score', optional: true, width: 90, format: '0.0' },
  { key: 'subScores.music', header: 'Music score', type: 'score', optional: true, width: 90, format: '0.0' },
  { key: 'subScores.performances', header: 'Performances score', type: 'score', optional: true, width: 130, format: '0.0' },
  { key: 'subScores.staging', header: 'Staging score', type: 'score', optional: true, width: 100, format: '0.0' },
  { key: 'updatedAt', header: 'Last changed', type: 'stamp', width: 140, format: 'd mmm yyyy h:mm' },
  { key: 'seq', header: 'Order', type: 'number', optional: true, width: 60, format: '0', hidden: true },
  { key: 'id', header: 'ID', type: 'id', width: 120, format: '@', hidden: true },
]

/** The columns that hold a show's details. (ID and "Last changed" are bookkeeping; createdAt lives only in "_sync".) */
var FIELD_COLUMNS = COLUMNS.filter(function (c) { return c.type !== 'id' && c.type !== 'stamp' })

/** The columns older versions of this script had, for sheets synced before the column list was recorded in "_sync". */
var LEGACY_KEYS = ['date', 'year', 'title', 'status', 'venue', 'category', 'format', 'rating', 'favourite', 'people', 'pricePaid', 'priceRetail', 'seat', 'time', 'ticketSource', 'tags', 'notes', 'seq']

/**
 * How each type of column is read and written.
 *   read(cell, env):  a cell from the sheet → a normalised value, so the sheet's and the app's copies compare equal.
 *   get(v, c):        the app's show → the same normalised value.
 *   put(v, c, value): sets the app's field from a normalised value (v is a copy that may be changed).
 *   cell(value):      a normalised value → what to write in the cell (default: as it is).
 *   blank:            the normalised value meaning "nothing", for optional fields.
 */
var TYPES = {
  text: {
    blank: '',
    read: function (x, env) { return x instanceof Date ? env.fmtDate(x) : str(x) },
    get: function (v, c) { return str(field(v, c)) },
    put: function (v, c, x) { setField(v, c, x || c.fallback || '') },
  },
  date: {
    blank: '',
    read: function (x, env) { return parseDate(x, env) },
    get: function (v, c) { return field(v, c) || '' },
    put: function (v, c, x) { setField(v, c, x || null) },
  },
  year: {
    blank: '',
    read: function (x) {
      var y = typeof x === 'number' ? x : parseInt(String(x), 10)
      return y >= 1900 && y <= 2200 ? Math.round(y) : ''
    },
    get: function (v) { return v.year || (v.date ? Number(String(v.date).slice(0, 4)) : '') },
    put: function () {}, // worked out from the date in applyFields
  },
  list: {
    blank: '',
    read: function (x) { return String(x).split(/[,;]/).map(str).filter(Boolean).join(', ') },
    get: function (v, c) { return (field(v, c) || []).map(str).filter(Boolean).join(', ') },
    put: function (v, c, x) { setField(v, c, x ? x.split(', ') : []) },
  },
  money: {
    blank: '',
    read: function (x) { return parseMoney(x) },
    get: function (v, c) { return num(field(v, c)) },
    put: function (v, c, x) { setField(v, c, x === '' ? null : x) },
  },
  number: {
    blank: '',
    read: function (x) { return typeof x === 'number' ? x : x === '' ? '' : isNaN(Number(x)) ? '' : Number(x) },
    get: function (v, c) { var x = field(v, c); return typeof x === 'number' ? x : '' },
    // Order (seq) is left out when blank; other numbers are cleared to null.
    put: function (v, c, x) { setField(v, c, x === '' ? (c.key === 'seq' ? undefined : null) : x) },
  },
  bool: {
    blank: false,
    read: function (x) { return x === true || /^(y|yes|true|x|✓|✔|♥|❤|1)$/i.test(String(x).trim()) },
    get: function (v, c) { return !!field(v, c) },
    put: function (v, c, x) { setField(v, c, x) },
  },
  rating: {
    blank: '',
    read: function (x) { return parseRating(x) },
    get: function (v) { return v.tenPlus ? '10+' : v.rating === null || v.rating === undefined ? '' : String(v.rating) },
    put: function (v, c, x) {
      v.tenPlus = x === '10+'
      v.rating = x === '' ? null : v.tenPlus ? 10 : Number(x)
    },
  },
  score: {
    blank: '',
    read: function (x) { var r = parseRating(x); return r === '' ? '' : r === '10+' ? 10 : Number(r) },
    get: function (v, c) { var x = field(v, c); return typeof x === 'number' ? x : '' },
    put: function (v, c, x) { setField(v, c, x === '' ? undefined : x) },
  },
  status: {
    blank: 'seen',
    read: function (x) {
      var st = String(x).trim().toLowerCase()
      return /^(coming|booked|upcoming)/.test(st) ? 'booked' : /^wish/.test(st) ? 'wishlist' : 'seen'
    },
    get: function (v) { return v.status === 'booked' || v.status === 'wishlist' ? v.status : 'seen' },
    put: function (v, c, x) { v.status = x },
    cell: function (x) { return STATUS_LABELS[x] },
  },
  time: {
    blank: '',
    read: function (x) {
      var t = String(x).trim().toLowerCase()
      return /^mat/.test(t) ? 'matinee' : /^(eve|night)/.test(t) ? 'evening' : ''
    },
    get: function (v) { return v.time || '' },
    put: function (v, c, x) { v.time = x || null },
  },
}

/** Reads a field, following "a.b" keys into nested objects. */
function field(v, c) {
  var path = c.key.split('.')
  var x = v
  for (var i = 0; i < path.length && x; i++) x = x[path[i]]
  return x
}

/** Sets a field, following "a.b" keys; undefined removes it (and an emptied nested object). Copies nested objects first. */
function setField(v, c, x) {
  var path = c.key.split('.')
  if (path.length === 1) {
    if (x === undefined) delete v[c.key]
    else v[c.key] = x
    return
  }
  var parent = assign({}, v[path[0]] || {})
  if (x === undefined) delete parent[path[1]]
  else parent[path[1]] = x
  if (Object.keys(parent).length) v[path[0]] = parent
  else delete v[path[0]]
}

/** Whether the app's show has this field at all (for optional fields, which are only set when they mean something). */
function hasField(v, c) {
  var path = c.key.split('.')
  return path.length === 1 ? path[0] in v : !!v[path[0]] && path[1] in v[path[0]]
}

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
      out = sync_(Array.isArray(body.visits) ? body.visits : [], body.settings)
    }
  } catch (err) {
    out = { ok: false, code: 'error', error: String((err && err.message) || err) }
  }
  return json_(out)
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON)
}

/** clientSettings: { values, changed } from the app (older versions of the app don't send it). */
function sync_(clientVisits, clientSettings) {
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

    var metaLast = meta.getLastRow()
    var metaRows = metaLast >= 2 ? meta.getRange(2, 1, metaLast - 1, 4).getValues() : []
    var known = metaRows.filter(function (r) { return r[0] && r[3] }).map(function (r) { return JSON.parse(r[3]) })

    // Columns added since the last sync are still empty: read them as unknown, then fill them in from the app.
    var syncedKeys = meta.getRange(1, 6).getValue()
    var newKeys = known.length ? newColumns(cols, syncedKeys ? JSON.parse(syncedKeys) : LEGACY_KEYS) : []
    var readCols = assign({}, cols)
    newKeys.forEach(function (k) { readCols[k] = -1 })
    env.refill = newKeys.length > 0

    var width = sh.getLastColumn()
    var last = lastDataRow_(sh, cols)
    var raw = last >= 2 ? sh.getRange(2, 1, last - 1, width).getValues() : []
    var rows = raw.map(function (values, i) { return readRow(values, readCols, env, i + 2) })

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

    // Snapshot for next time, and the columns it covered.
    if (metaLast >= 2) meta.getRange(2, 1, metaLast - 1, 4).clearContent()
    if (plan.visits.length)
      meta.getRange(2, 1, plan.visits.length, 4).setValues(plan.visits.map(function (v) { return [v.id, v.updatedAt, v.deleted ? 'yes' : '', JSON.stringify(v)] }))
    meta.getRange(1, 5, 1, 2).setValues([['columns', JSON.stringify(presentColumns(cols))]])

    var settings = clientSettings && clientSettings.values ? syncSettings_(ss, clientSettings) : undefined
    SpreadsheetApp.flush()

    return {
      ok: true,
      visits: plan.visits,
      settings: settings,
      sheetUrl: ss.getUrl(),
      changes: { sheetRows: plan.rowWrites.length, added: plan.appends.length, removed: plan.deletes.length },
    }
  } finally {
    lock.releaseLock()
  }
}

/** Merges the Settings tab with the app's settings, rewrites the tab if that changed anything, and returns the result. */
function syncSettings_(ss, client) {
  var sh = ss.getSheetByName(SETTINGS)
  var existed = !!sh
  if (!sh) sh = ensureSettings_(ss)
  var last = sh.getLastRow()
  var rows = last >= 2 ? sh.getRange(2, 1, last - 1, 3).getValues() : []
  var inSheet = existed ? settingsFromRows(rows) : {}
  var merged = mergeSettings(inSheet, client.values, client.changed || null)
  if (!existed || stableJson(merged) !== stableJson(inSheet)) {
    var out = settingsToRows(merged, rows)
    if (last >= 2) sh.getRange(2, 1, last - 1, 3).clearContent()
    if (out.length) sh.getRange(2, 1, out.length, 3).setValues(out)
  }
  return merged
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
 * env.refill: columns were just added, so write every row once to fill them in.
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
      if (env.refill || at.fresh || at.row.id !== v.id || !sameFields(fieldsOf(v), at.row.fields) || !sameMoment(at.row.stamp, v.updatedAt))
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

/** The detail columns the sheet has. */
function presentColumns(cols) {
  return FIELD_COLUMNS.filter(function (c) { return cols[c.key] >= 0 }).map(function (c) { return c.key })
}

/** Detail columns in the sheet now that weren't there at the last sync. */
function newColumns(cols, syncedKeys) {
  return presentColumns(cols).filter(function (k) { return syncedKeys.indexOf(k) < 0 })
}

/**
 * One sheet row → { rowNum, id, stamp, fields }. Only columns the sheet has are read: a field without a column
 * is left as the app has it.
 */
function readRow(values, cols, env, rowNum) {
  var fields = {}
  FIELD_COLUMNS.forEach(function (c) {
    if (cols[c.key] < 0) return
    var x = values[cols[c.key]]
    fields[c.key] = TYPES[c.type].read(x === null || x === undefined ? '' : x, env)
  })
  if (fields.date) fields.year = Number(fields.date.slice(0, 4))
  var get = function (key) { return cols[key] >= 0 ? values[cols[key]] : '' }
  return { rowNum: rowNum, id: String(get('id') || '').trim(), stamp: toIso(get('updatedAt')), fields: fields }
}

/** The sheet's view of a show, normalised so the app's copy and the sheet's copy compare equal. */
function fieldsOf(v) {
  var f = {}
  FIELD_COLUMNS.forEach(function (c) { f[c.key] = TYPES[c.type].get(v, c) })
  return f
}

/** Compares the fields the sheet row has (a column she removed doesn't count as a change). */
function sameFields(app, row) {
  for (var k in row) if (app[k] !== row[k]) return false
  return true
}

/** Sheets keeps times to about a millisecond, so compare to the second. */
function sameMoment(a, b) {
  if (!a || !b) return a === b
  return Math.abs(new Date(a).getTime() - new Date(b).getTime()) < 1000
}

/** The show with the row's fields applied. Fields the row doesn't have are kept from `base`. */
function applyFields(base, f, env) {
  var v = assign({}, base)
  FIELD_COLUMNS.forEach(function (c) {
    if (!(c.key in f)) return
    var t = TYPES[c.type]
    if (c.optional && f[c.key] === t.blank && !hasField(base, c)) return
    t.put(v, c, f[c.key])
  })
  v.year = v.date ? Number(String(v.date).slice(0, 4)) : f.year || base.year || Number(env.now.slice(0, 4))
  return v
}

/** Fills `values` (a whole row) with the show, leaving columns the script doesn't own untouched. */
function visitToCells(v, cols, values) {
  var f = fieldsOf(v)
  FIELD_COLUMNS.forEach(function (c) {
    if (cols[c.key] < 0) return
    var t = TYPES[c.type]
    values[cols[c.key]] = t.cell ? t.cell(f[c.key]) : f[c.key]
  })
  if (cols.id >= 0) values[cols.id] = v.id
  if (cols.updatedAt >= 0) values[cols.updatedAt] = v.updatedAt ? new Date(v.updatedAt) : ''
  return values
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

// ─── Settings tab (no Google services; tested too) ──────────────────────────

/**
 * The Settings tab: one row per setting, "Setting | Value | About". She can edit the values; the About column is
 * there to explain them. Goals are one row each: "Goal for 2026 | 60".
 */
var SETTING_ROWS = [
  { key: 'displayName', label: 'Your name', about: 'Shown on your year in review and on cards you share.' },
  { key: 'categories', label: 'Categories', about: 'The kinds of show you log, separated by commas. Theatre covers musicals.' },
]
var GOAL_LABEL = /^goal for (\d{4})$/i
var GOAL_ABOUT = 'How many shows you’d like to see that year. Add a row like this for another year.'

/** The tab's rows → { displayName, categories, goals }. An empty Categories cell counts as not set. */
function settingsFromRows(rows) {
  var out = { displayName: '', goals: {} }
  rows.forEach(function (r) {
    var label = str(r[0]).toLowerCase()
    var value = r[1]
    var m = GOAL_LABEL.exec(label)
    if (m) {
      var n = typeof value === 'number' ? value : parseInt(String(value), 10)
      if (n > 0) out.goals[m[1]] = Math.round(n)
    } else if (label === 'your name') {
      out.displayName = str(value)
    } else if (label === 'categories') {
      var list = String(value).split(/[,;]/).map(str).filter(Boolean)
      if (list.length) out.categories = list
    }
  })
  return out
}

/** Settings → the tab's rows: the known settings, then goals (newest year first), then any rows of her own. */
function settingsToRows(s, existing) {
  var out = []
  if ('displayName' in s) out.push(['Your name', s.displayName || '', SETTING_ROWS[0].about])
  if (s.categories) out.push(['Categories', s.categories.join(', '), SETTING_ROWS[1].about])
  Object.keys(s.goals || {})
    .sort(function (a, b) { return Number(b) - Number(a) })
    .forEach(function (y) { out.push(['Goal for ' + y, s.goals[y], GOAL_ABOUT]) })
  ;(existing || []).forEach(function (r) {
    var label = str(r[0]).toLowerCase()
    if (label && label !== 'your name' && label !== 'categories' && !GOAL_LABEL.test(label)) out.push([r[0], r[1], r[2]])
  })
  return out
}

/**
 * The sheet's settings and the app's, merged one setting at a time. The app's value wins where the app changed it
 * since its last sync (`changed`) or the sheet doesn't have it; otherwise the sheet's value (perhaps edited by hand)
 * wins. `changed` is null when this device has never synced its settings: then the sheet wins wherever it has a value.
 */
function mergeSettings(sheet, app, changed) {
  var out = {}
  ;['displayName', 'categories', 'goals'].forEach(function (k) {
    var useApp = !(k in sheet) || (changed && changed.indexOf(k) >= 0)
    if (useApp && app[k] !== undefined) out[k] = app[k]
    else if (k in sheet) out[k] = sheet[k]
  })
  return out
}

/** JSON with object keys sorted, so the same settings always compare equal. */
function stableJson(x) {
  if (Array.isArray(x)) return '[' + x.map(stableJson).join(',') + ']'
  if (x && typeof x === 'object')
    return '{' + Object.keys(x).sort().filter(function (k) { return x[k] !== undefined }).map(function (k) { return JSON.stringify(k) + ':' + stableJson(x[k]) }).join(',') + '}'
  return JSON.stringify(x)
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

/**
 * Creates or repairs the Shows and _sync tabs. Safe to run again. (The Settings tab is made by the first sync,
 * from the app's settings.)
 */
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
    if (c.wrap) range.setWrap(true)
    sh.setColumnWidth(i + 1, c.width)
    if (c.hidden) sh.hideColumns(i + 1)
    var rule = null
    if (c.list) rule = SpreadsheetApp.newDataValidation().requireValueInList(c.list, true).setAllowInvalid(true).build()
    else if (c.type === 'bool') rule = SpreadsheetApp.newDataValidation().requireCheckbox().build()
    else if (c.type === 'date') rule = SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(true).build()
    if (rule) range.setDataValidation(rule)
  })
}

function ensureSettings_(ss) {
  var sh = ss.getSheetByName(SETTINGS)
  if (!sh) {
    sh = ss.insertSheet(SETTINGS, Math.min(1, ss.getSheets().length))
    sh.getRange(1, 1, 1, 3).setValues([['Setting', 'Value', 'About']]).setFontWeight('bold').setBackground('#FCE4EC')
    sh.setFrozenRows(1)
    sh.setColumnWidth(1, 160)
    sh.setColumnWidth(2, 420)
    sh.setColumnWidth(3, 460)
    sh.getRange('B:B').setNumberFormat('@')
    sh.getRange('C:C').setFontColor('#7A6A7B').setWrap(true)
  }
  return sh
}

function ensureMeta_(ss) {
  var meta = ss.getSheetByName(META)
  if (!meta) {
    meta = ss.insertSheet(META)
    meta.getRange(1, 1, 1, 4).setValues([['id', 'updatedAt', 'deleted', 'json']]).setFontWeight('bold')
    meta.getRange('A:F').setNumberFormat('@')
    meta.hideSheet()
    ss.setActiveSheet(ss.getSheetByName(SHOWS) || ss.getSheets()[0])
  }
  return meta
}

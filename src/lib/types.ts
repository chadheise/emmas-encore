export type TimeOfDay = 'matinee' | 'evening'

/** One trip to see a performance. Shows, venues and people are derived from visits. */
export interface Visit {
  id: string
  title: string
  category: string
  /** Optional: '' when not known. */
  venue: string
  /** The only required "when". Always set; matches date when there is one. */
  year: number
  /** Optional exact date, YYYY-MM-DD. */
  date: string | null
  /** Position within the year for shows without an exact date (from her lists), used for ordering. */
  seq?: number
  time: TimeOfDay | null
  /** Optional. 1–10 in half-point steps (e.g. 7.5); null if not rated. When tenPlus is true, rating is 10. */
  rating: number | null
  tenPlus: boolean
  pricePaid: number | null
  priceRetail: number | null
  seat: string
  people: string[]
  notes: string
  favourite: boolean
  createdAt: string
  updatedAt: string
  /** Soft-delete tombstone so deletes sync between devices. */
  deleted?: boolean
}

export type VisitInput = Omit<Visit, 'id' | 'createdAt' | 'updatedAt' | 'deleted'>

export type ThemePref = 'light' | 'dark' | 'system'

export interface Settings {
  /** Schema version for one-off migrations. */
  version?: number
  theme: ThemePref
  /** Name shown on the shareable year in review. */
  displayName?: string
  categories: string[]
  /** Google Sheet sync: the Apps Script web app URL (when not built in) and the sync password. */
  sheetUrl?: string
  sheetPassword?: string
  /** Link to the Google Sheet itself, learned from the first sync. */
  sheetLink?: string
}

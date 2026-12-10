export type TimeOfDay = 'matinee' | 'evening'

/** seen = in the diary; booked = a ticket for a future date ("Coming up"); wishlist = wants to see it. */
export type VisitStatus = 'seen' | 'booked' | 'wishlist'

export type SubScoreKey = 'story' | 'music' | 'performances' | 'staging'
export type SubScores = Partial<Record<SubScoreKey, number>>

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
  /** Soft-delete marker, so a delete can be undone. */
  deleted?: boolean

  // ---- Everything below is optional (older entries simply don't have it). ----
  /** Missing means 'seen'. */
  status?: VisitStatus
  /** Wishlist: when the run ends, YYYY-MM-DD. */
  closingDate?: string | null
  /** A second level under the category, e.g. Musical or Play under Theatre, Stand-up under Comedy. */
  format?: string
  /** New writing, Revival, West End transfer, Broadway import, Fringe, Preview, Press night… */
  origin?: string[]
  /** Her own tags: "jukebox", "Shakespeare", "cried"… */
  tags?: string[]
  /** How she got the ticket: Rush, Lottery, TodayTix, Day seat, Comp, Full price… */
  ticketSource?: string
  /** Optional 1–10 (half points) scores for parts of the show; the overall rating stays the headline. */
  subScores?: SubScores
  /** Running time in minutes (including interval). */
  runtime?: number | null
  /** Comedian, artist, band or company. */
  performer?: string
  /** Comedy or music: tour or show name. */
  tour?: string
  support?: string
  /** Theatre, dance, opera: who she saw in it. */
  cast?: string
  understudy?: boolean
  /** Comedy: a work-in-progress show. */
  wip?: boolean
  setlist?: string
  /** NT Live, a cinema screening or a stream rather than live in the room. */
  recorded?: boolean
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
  /** Yearly show goals, e.g. { 2026: 60 }. */
  goals?: Record<string, number>
  /** Milestone ids she has already been told about. */
  seenMilestones?: string[]
  /** Google Sheet sync: the Apps Script web app URL (when not built in) and the sync password. */
  sheetUrl?: string
  sheetPassword?: string
  /** Link to the Google Sheet itself, learned from the first sync. */
  sheetLink?: string
  /** Show generated posters on the ticket cards. Missing means yes. */
  posters?: boolean
  /** The shared settings as last agreed with the Google Sheet, to tell which ones changed on this device since. */
  syncedShared?: SharedSettings
}

/** Settings kept in the Google Sheet's Settings tab, the same on every device. The rest belong to one device. */
export const SHARED_KEYS = ['displayName', 'categories', 'goals'] as const
export type SharedSettings = Partial<Pick<Settings, (typeof SHARED_KEYS)[number]>>

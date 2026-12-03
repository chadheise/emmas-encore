export type TimeOfDay = 'matinee' | 'evening'

/** One trip to see a performance. Shows, venues and people are derived from visits. */
export interface Visit {
  id: string
  title: string
  category: string
  venue: string
  /** ISO date, YYYY-MM-DD */
  date: string
  time: TimeOfDay | null
  /** 1–10 in half-point steps (e.g. 7.5). When tenPlus is true, rating is 10. */
  rating: number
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
  supabaseUrl?: string
  supabaseAnonKey?: string
}

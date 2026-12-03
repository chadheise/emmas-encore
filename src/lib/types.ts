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
  /** Whole number 1–10. When tenPlus is true, rating is 10. */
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
  theme: ThemePref
  categories: string[]
  supabaseUrl?: string
  supabaseAnonKey?: string
}

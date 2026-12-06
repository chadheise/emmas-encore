import type { SubScoreKey, Visit } from './types'

/**
 * What can be recorded for each kind of show. Formats are a second level under the category;
 * custom categories get the "Other" set, and she can always type her own format.
 */
export const FORMATS: Record<string, string[]> = {
  Theatre: ['Musical', 'Play', 'Panto', 'Immersive', 'Cabaret', 'Improv'],
  Comedy: ['Stand-up', 'Comedy night', 'Improv', 'Sketch', 'Live podcast'],
  Music: ['Gig', 'Festival', 'Orchestral', 'Jazz', 'Secret gig'],
  Dance: ['Ballet', 'Contemporary', 'Tap', 'Ballroom'],
  Opera: ['Opera', 'Operetta'],
  Other: [],
}

export const formatsFor = (category: string) => FORMATS[category] ?? FORMATS.Other

export const ORIGINS = ['New writing', 'Revival', 'West End transfer', 'Broadway import', 'Fringe', 'Preview', 'Press night'] as const

export const TICKET_SOURCES = ['Full price', 'Rush', 'Lottery', 'TodayTix', 'Day seat', 'Discount', 'Members', 'Comp', 'Resale'] as const

export const SUB_SCORES: { key: SubScoreKey; label: string }[] = [
  { key: 'story', label: 'Story' },
  { key: 'music', label: 'Music' },
  { key: 'performances', label: 'Performances' },
  { key: 'staging', label: 'Staging' },
]

/** Which sub-scores make sense for a category (comedy has no "music" or "staging" to speak of). */
export function subScoresFor(category: string): typeof SUB_SCORES {
  if (category === 'Comedy') return SUB_SCORES.filter((s) => s.key === 'story' || s.key === 'performances')
  if (category === 'Music') return SUB_SCORES.filter((s) => s.key !== 'story')
  return SUB_SCORES
}

export const subScoreLabel = (key: SubScoreKey, category: string) =>
  category === 'Comedy' ? (key === 'story' ? 'Material' : 'Delivery') : SUB_SCORES.find((s) => s.key === key)!.label

type TextField = 'performer' | 'tour' | 'support' | 'cast' | 'setlist'
type Toggle = 'understudy' | 'wip' | 'recorded'

export interface KindFields {
  text: { key: TextField; label: string; placeholder: string }[]
  toggles: { key: Toggle; label: string; hint: string }[]
}

const RECORDED = { key: 'recorded', label: 'Screening', hint: 'NT Live, cinema or a stream, not live in the room' } as const

/** The extra fields shown in the form for each category. */
export function fieldsFor(category: string): KindFields {
  switch (category) {
    case 'Theatre':
      return {
        text: [{ key: 'cast', label: 'Cast you saw', placeholder: 'e.g. Jonathan Bailey, Sharon D Clarke' }],
        toggles: [{ key: 'understudy', label: 'Understudy on', hint: 'An understudy or cover played a lead' }, RECORDED],
      }
    case 'Comedy':
      return {
        text: [
          { key: 'performer', label: 'Comedian', placeholder: 'e.g. Phil Wang' },
          { key: 'tour', label: 'Show or tour', placeholder: 'e.g. Peach Fuzz' },
          { key: 'support', label: 'Support act', placeholder: '' },
        ],
        toggles: [{ key: 'wip', label: 'Work in progress', hint: 'A try-out of new material' }],
      }
    case 'Music':
      return {
        text: [
          { key: 'performer', label: 'Artist', placeholder: 'e.g. Maisie Peters' },
          { key: 'support', label: 'Support act', placeholder: '' },
          { key: 'tour', label: 'Tour', placeholder: '' },
          { key: 'setlist', label: 'Setlist link', placeholder: 'setlist.fm link' },
        ],
        toggles: [RECORDED],
      }
    case 'Dance':
    case 'Opera':
      return {
        text: [
          { key: 'performer', label: 'Company', placeholder: category === 'Opera' ? 'e.g. English National Opera' : 'e.g. Royal Ballet' },
          { key: 'cast', label: 'Principals', placeholder: '' },
        ],
        toggles: [RECORDED],
      }
    default:
      return { text: [{ key: 'performer', label: 'Performer', placeholder: '' }], toggles: [RECORDED] }
  }
}

/** Visits that are diary entries (not plans). */
export const isSeen = (v: Pick<Visit, 'status'>) => !v.status || v.status === 'seen'

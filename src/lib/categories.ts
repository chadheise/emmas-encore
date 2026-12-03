import { Drama, Laugh, Music, Mic, Sparkles, Footprints, Crown, Ticket, type LucideIcon } from 'lucide-react'

export const DEFAULT_CATEGORIES = ['Theatre', 'Musical', 'Comedy', 'Music', 'Dance', 'Opera', 'Other']

/**
 * Category colours, in a fixed order. Validated for colour-blind separation on both the
 * light (#fff) and dark (#2A1A2C) surfaces. Custom categories fold into the neutral "Other" grey.
 */
const COLOURS: Record<string, string> = {
  Theatre: '#E8457A',
  Musical: '#7B52D1',
  Comedy: '#C98A12',
  Music: '#1C93B0',
  Dance: '#F06A3B',
  Opera: '#A8418F',
}
export const OTHER_COLOUR = '#8A7F8C'

const ICONS: Record<string, LucideIcon> = {
  Theatre: Drama,
  Musical: Sparkles,
  Comedy: Laugh,
  Music: Music,
  Dance: Footprints,
  Opera: Crown,
  Other: Ticket,
}

export function categoryColour(c: string): string {
  return COLOURS[c] ?? OTHER_COLOUR
}

export function categoryIcon(c: string): LucideIcon {
  return ICONS[c] ?? (/(stand.?up|comed)/i.test(c) ? Laugh : /(gig|concert|band)/i.test(c) ? Mic : Ticket)
}

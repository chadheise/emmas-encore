import type { Visit, VisitInput } from './types'
import { LONDON_VENUES } from './venues'
import builtIn from '../../data/show-catalogue.json'

/**
 * One spelling per show and venue, so "Old Vic", "the old vic" and "The Old Vic" are the same place
 * everywhere (diary, stats, Tidy up). Names are matched loosely (case, "the", apostrophes, "&" vs "and",
 * punctuation) against the London venue list, the show catalogue and a few known shorthands, and then against the
 * names already in her diary. So once a show or venue is in the diary, typing it again loosely gives the same
 * spelling; there's no separate list of her names to keep up. To fix a spelling, use Settings → Tidy up.
 */
export function loose(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’'`]/g, '')
    .replace(/&/g, ' and ')
    .replace(/^\s*the\s+/, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

const VENUE_ALIASES: Record<string, string> = {
  olivier: 'National Theatre – Olivier',
  'olivier theatre': 'National Theatre – Olivier',
  'national theatre olivier': 'National Theatre – Olivier',
  lyttelton: 'National Theatre – Lyttelton',
  'lyttelton theatre': 'National Theatre – Lyttelton',
  dorfman: 'National Theatre – Dorfman',
  'dorfman theatre': 'National Theatre – Dorfman',
  'soho place': '@sohoplace',
  sohoplace: '@sohoplace',
  'old vic theatre': 'The Old Vic',
  bridge: 'The Bridge Theatre',
  globe: 'Shakespeare’s Globe',
  'globe theatre': 'Shakespeare’s Globe',
  'drury lane': 'Theatre Royal Drury Lane',
  haymarket: 'Theatre Royal Haymarket',
  palladium: 'London Palladium',
  'regents park': 'Regent’s Park Open Air Theatre',
  'regents park open air': 'Regent’s Park Open Air Theatre',
  'open air theatre': 'Regent’s Park Open Air Theatre',
  o2: 'The O2',
  'o2 arena': 'The O2',
  'indigo o2': 'indigo at The O2',
  'wembley arena': 'OVO Arena Wembley',
  wembley: 'Wembley Stadium',
  'albert hall': 'Royal Albert Hall',
  coliseum: 'London Coliseum',
  'eno coliseum': 'London Coliseum',
  hampstead: 'Hampstead Theatre',
  almeida: 'Almeida Theatre',
  donmar: 'Donmar Warehouse',
  kiln: 'Kiln Theatre',
  menier: 'Menier Chocolate Factory',
  'royal court': 'Royal Court Theatre',
  'troubadour wembley park': 'Troubadour Wembley Park Theatre',
  'southwark playhouse elephant and castle': 'Southwark Playhouse Elephant',
  'hyde park': 'BST Hyde Park',
  bst: 'BST Hyde Park',
}

const TITLE_ALIASES: Record<string, string> = {
  'two strangers': 'Two Strangers (Carry a Cake Across New York)',
  'two strangers carry a cake across new york': 'Two Strangers (Carry a Cake Across New York)',
  'hello dolly': 'Hello, Dolly!',
  'much ado': 'Much Ado About Nothing',
  'midsummer nights dream': "A Midsummer Night's Dream",
  'a midsummer nights dream': "A Midsummer Night's Dream",
  'streetcar named desire': 'A Streetcar Named Desire',
  'little foxes': 'The Little Foxes',
  'little big things': 'The Little Big Things',
  'ministry of lesbian affairs': 'The Ministry of Lesbian Affairs',
  'boys from black stuff': 'Boys from the Blackstuff',
  'whodunnit unrehearsed': 'Whodunnit [Unrehearsed]',
  'unlikely pilgrimage of harold fry': 'The Unlikely Pilgrimage of Harold Fry',
  'harold fry': 'The Unlikely Pilgrimage of Harold Fry',
  'curious case of benjamin button': 'Benjamin Button',
  oliver: 'Oliver!',
  'mamma mia': 'Mamma Mia!',
  'les mis': 'Les Misérables',
  'les miserables': 'Les Misérables',
  'phantom of opera': 'The Phantom of the Opera',
  'book of mormon': 'The Book of Mormon',
  'cursed child': 'Harry Potter and the Cursed Child',
  'showstopper improvised musical': 'Showstopper',
  'six the musical': 'Six',
  'the choir of man': 'Choir of Man',
  'anja magliano': 'Ania Magliano',
  'danny elfman concert': 'The Music of Tim Burton, Danny Elfman & Beyond',
  'tim burton orchestra': 'The Music of Tim Burton, Danny Elfman & Beyond',
  'music of tim burton': 'The Music of Tim Burton, Danny Elfman & Beyond',
  mgk: 'Machine Gun Kelly',
  'mumford sons': 'Mumford & Sons',
  'elis and john': 'Elis & John: That Feels Significant',
}

function table(names: string[], aliases: Record<string, string>): Map<string, string> {
  const m = new Map<string, string>()
  for (const n of names) if (n && !m.has(loose(n))) m.set(loose(n), n)
  for (const [k, v] of Object.entries(aliases)) m.set(loose(k), v)
  return m
}

const VENUES = table(LONDON_VENUES, VENUE_ALIASES)
const TITLES = table(
  (builtIn.shows as { title: string }[]).map((s) => s.title),
  TITLE_ALIASES,
)

/** The spellings already in her diary, to match new entries against. Build it with `diaryNames`. */
export interface DiaryNames {
  titles: Map<string, string>
  venues: Map<string, string>
}

/** The titles and venues in her diary (deleted shows aside). The first spelling of a name wins. */
export function diaryNames(visits: Visit[]): DiaryNames {
  const live = visits.filter((v) => !v.deleted)
  return {
    titles: table(
      live.map((v) => v.title),
      {},
    ),
    venues: table(
      live.map((v) => v.venue),
      {},
    ),
  }
}

const pick = (name: string, known: Map<string, string>, diary?: Map<string, string>) => {
  if (!name.trim()) return ''
  const k = loose(name)
  return known.get(k) ?? diary?.get(k) ?? name.trim()
}
export const canonicalVenue = (name: string, diary?: DiaryNames) => pick(name, VENUES, diary?.venues)
export const canonicalTitle = (name: string, diary?: DiaryNames) => pick(name, TITLES, diary?.titles)

/** Apply canonical spellings to a show's title and venue (everything else untouched). */
export function canonicalise<T extends Partial<Pick<VisitInput, 'title' | 'venue'>>>(v: T, diary?: DiaryNames): T {
  const out = { ...v }
  if (typeof v.title === 'string') out.title = canonicalTitle(v.title, diary)
  if (typeof v.venue === 'string') out.venue = canonicalVenue(v.venue, diary)
  return out
}

/** Canonicalise a whole diary; only visits that change get a new updatedAt. */
export function canonicaliseAll(vs: Visit[], stamp: string): Visit[] {
  return vs.map((v) => {
    const c = canonicalise(v)
    return c.title !== v.title || c.venue !== v.venue ? { ...c, updatedAt: stamp } : v
  })
}

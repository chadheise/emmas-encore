/** Starter suggestions; Emma's own venues are added automatically as she logs shows. */
export const LONDON_VENUES = [
  // West End
  'Adelphi Theatre', 'Aldwych Theatre', 'Ambassadors Theatre', 'Apollo Theatre', 'Apollo Victoria Theatre',
  'Cambridge Theatre', 'Criterion Theatre', 'Dominion Theatre', 'Duchess Theatre', 'Duke of York’s Theatre',
  'Fortune Theatre', 'Garrick Theatre', 'Gielgud Theatre', 'Gillian Lynne Theatre', 'Harold Pinter Theatre',
  'His Majesty’s Theatre', 'London Palladium', 'Lyceum Theatre', 'Lyric Theatre', 'Noël Coward Theatre',
  'Novello Theatre', 'Palace Theatre', 'Phoenix Theatre', 'Piccadilly Theatre', 'Playhouse Theatre',
  'Prince Edward Theatre', 'Prince of Wales Theatre', 'Savoy Theatre', 'Shaftesbury Theatre', 'Sondheim Theatre',
  'St Martin’s Theatre', 'Theatre Royal Drury Lane', 'Theatre Royal Haymarket', 'Trafalgar Theatre',
  'Vaudeville Theatre', 'Victoria Palace Theatre', 'Wyndham’s Theatre', '@sohoplace',
  // Subsidised & off-West End
  'National Theatre – Olivier', 'National Theatre – Lyttelton', 'National Theatre – Dorfman',
  'The Old Vic', 'Young Vic', 'Donmar Warehouse', 'Almeida Theatre', 'Royal Court Theatre', 'The Bridge Theatre',
  'Barbican Theatre', 'Shakespeare’s Globe', 'Sam Wanamaker Playhouse', 'Hampstead Theatre', 'Menier Chocolate Factory',
  'Southwark Playhouse', 'Southwark Playhouse Borough', 'Southwark Playhouse Elephant', 'Kiln Theatre', 'Lyric Hammersmith', 'Hackney Empire', 'Arcola Theatre', 'Bush Theatre',
  'Park Theatre', 'Orange Tree Theatre', 'Regent’s Park Open Air Theatre', 'Kings Head Theatre', 'The Other Palace',
  'Riverside Studios', 'Battersea Arts Centre', 'Jermyn Street Theatre', 'Trafalgar Studios', 'Union Theatre',
  'Theatre Royal Stratford East', 'Marylebone Theatre', 'Hampton Court Theatre', 'Sadler’s Wells', 'Peacock Theatre',
  'London Coliseum', 'Royal Opera House', 'Linbury Theatre', 'Charing Cross Theatre', 'Arts Theatre',
  'Troubadour Wembley Park Theatre', 'Tom Stoppard Theatre', 'House of Sisters Grimm', 'Lightroom', 'Kenwood House', 'Somerset House',
  // Music & comedy
  'Royal Albert Hall', 'Royal Festival Hall', 'Queen Elizabeth Hall', 'Wigmore Hall', 'Barbican Hall',
  'Cadogan Hall', 'Southbank Centre', 'The O2', 'OVO Arena Wembley', 'Wembley Stadium', 'Eventim Apollo',
  'O2 Academy Brixton', 'O2 Shepherd’s Bush Empire', 'Roundhouse', 'KOKO', 'Alexandra Palace', 'Union Chapel',
  'Ronnie Scott’s', 'Soho Theatre', 'The Comedy Store', 'Top Secret Comedy Club', 'The Bill Murray', 'Leicester Square Theatre',
  'Bloomsbury Theatre', 'Troxy', 'Electric Ballroom', 'Scala', 'The Clapham Grand', 'indigo at The O2', 'Bush Hall',
  'BST Hyde Park', 'Tottenham Hotspur Stadium', 'The Tommyfield',
]

/** The Society of London Theatre's West End houses: the "theatre bingo" card. */
export const WEST_END_THEATRES = [
  'Adelphi Theatre', 'Aldwych Theatre', 'Ambassadors Theatre', 'Apollo Theatre', 'Apollo Victoria Theatre',
  'Cambridge Theatre', 'Criterion Theatre', 'Dominion Theatre', 'Duchess Theatre', 'Duke of York’s Theatre',
  'Fortune Theatre', 'Garrick Theatre', 'Gielgud Theatre', 'Gillian Lynne Theatre', 'Harold Pinter Theatre',
  'His Majesty’s Theatre', 'London Palladium', 'Lyceum Theatre', 'Lyric Theatre', 'Noël Coward Theatre',
  'Novello Theatre', 'Palace Theatre', 'Phoenix Theatre', 'Piccadilly Theatre', 'Playhouse Theatre',
  'Prince Edward Theatre', 'Prince of Wales Theatre', 'Savoy Theatre', 'Shaftesbury Theatre', 'Sondheim Theatre',
  'St Martin’s Theatre', 'Theatre Royal Drury Lane', 'Theatre Royal Haymarket', 'Trafalgar Theatre',
  'Vaudeville Theatre', 'Victoria Palace Theatre', 'Wyndham’s Theatre', '@sohoplace',
]

export const NT_STAGES = ['National Theatre – Olivier', 'National Theatre – Lyttelton', 'National Theatre – Dorfman']

export type VenueGroup = 'West End' | 'National Theatre' | 'Off-West End & fringe' | 'Arenas & music venues' | 'Other'

const ARENAS = new Set(
  [
    'Royal Albert Hall', 'Royal Festival Hall', 'Queen Elizabeth Hall', 'Wigmore Hall', 'Barbican Hall', 'Cadogan Hall',
    'The O2', 'OVO Arena Wembley', 'Wembley Stadium', 'Eventim Apollo', 'O2 Academy Brixton', 'O2 Shepherd’s Bush Empire',
    'Roundhouse', 'KOKO', 'Alexandra Palace', 'Union Chapel', 'Ronnie Scott’s', 'Troxy', 'Electric Ballroom', 'Scala',
    'The Clapham Grand', 'indigo at The O2', 'Bush Hall', 'BST Hyde Park', 'Tottenham Hotspur Stadium', 'The Tommyfield',
    'The Comedy Store', 'Top Secret Comedy Club', 'The Bill Murray', 'Somerset House',
  ].map(simple),
)
const WEST_END = new Set(WEST_END_THEATRES.map(simple))
const OFF_WEST_END = new Set(
  LONDON_VENUES.slice(LONDON_VENUES.indexOf('The Old Vic'), LONDON_VENUES.indexOf('Royal Albert Hall')).map(simple),
)

function simple(s: string): string {
  return s.toLowerCase().replace(/[’']/g, '').replace(/^the\s+/, '').replace(/[^a-z0-9@]+/g, ' ').trim()
}

/** Rough grouping for "fringe vs West End" comparisons. */
export function venueGroup(venue: string): VenueGroup | null {
  const k = simple(venue)
  if (!k) return null
  if (k.startsWith('national theatre')) return 'National Theatre'
  if (WEST_END.has(k)) return 'West End'
  if (ARENAS.has(k)) return 'Arenas & music venues'
  if (OFF_WEST_END.has(k) || /playhouse|studio|theatre|vic|warehouse|palace/.test(k)) return 'Off-West End & fringe'
  return 'Other'
}

/** Is this venue the given West End theatre (ignoring "The", apostrophes and case)? */
export const sameVenue = (a: string, b: string) => simple(a) === simple(b)

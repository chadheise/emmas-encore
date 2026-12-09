/**
 * Where London's venues are, for the venue map. Coordinates are approximate (to within a street or so),
 * which is plenty for a map of where she's been. Venues not listed here are shown as "not on the map".
 */
import { byVenue, type Grouped } from './stats'
import type { Visit } from './types'

export type LatLng = [lat: number, lng: number]

const VENUES: Record<string, LatLng> = {
  // West End
  'Adelphi Theatre': [51.5104, -0.1222],
  'Aldwych Theatre': [51.5129, -0.1195],
  'Ambassadors Theatre': [51.5128, -0.1275],
  'Apollo Theatre': [51.5116, -0.133],
  'Apollo Victoria Theatre': [51.4963, -0.143],
  'Cambridge Theatre': [51.5137, -0.1265],
  'Criterion Theatre': [51.5098, -0.1342],
  'Dominion Theatre': [51.517, -0.1301],
  'Duchess Theatre': [51.5118, -0.1199],
  'Duke of York’s Theatre': [51.5103, -0.1265],
  'Fortune Theatre': [51.5127, -0.121],
  'Garrick Theatre': [51.5098, -0.1273],
  'Gielgud Theatre': [51.5116, -0.1334],
  'Gillian Lynne Theatre': [51.5155, -0.1211],
  'Harold Pinter Theatre': [51.5093, -0.1319],
  'His Majesty’s Theatre': [51.5085, -0.1318],
  'London Palladium': [51.5141, -0.1404],
  'Lyceum Theatre': [51.5115, -0.1199],
  'Lyric Theatre': [51.5115, -0.1327],
  'Noël Coward Theatre': [51.5108, -0.1272],
  'Novello Theatre': [51.5122, -0.119],
  'Palace Theatre': [51.5131, -0.1289],
  'Phoenix Theatre': [51.5145, -0.1288],
  'Piccadilly Theatre': [51.5112, -0.1352],
  'Playhouse Theatre': [51.5068, -0.1231],
  'Prince Edward Theatre': [51.5137, -0.131],
  'Prince of Wales Theatre': [51.5095, -0.1323],
  'Savoy Theatre': [51.5103, -0.1205],
  'Shaftesbury Theatre': [51.5153, -0.1257],
  'Sondheim Theatre': [51.5118, -0.1314],
  'St Martin’s Theatre': [51.5122, -0.1276],
  'Theatre Royal Drury Lane': [51.5128, -0.1203],
  'Theatre Royal Haymarket': [51.5089, -0.1317],
  'Trafalgar Theatre': [51.5072, -0.127],
  'Trafalgar Studios': [51.5072, -0.127],
  'Vaudeville Theatre': [51.5102, -0.1226],
  'Victoria Palace Theatre': [51.4966, -0.1418],
  'Wyndham’s Theatre': [51.5112, -0.1279],
  '@sohoplace': [51.516, -0.131],
  // Subsidised and off-West End
  'National Theatre – Olivier': [51.5071, -0.1142],
  'National Theatre – Lyttelton': [51.5073, -0.115],
  'National Theatre – Dorfman': [51.5068, -0.1153],
  'The Old Vic': [51.5021, -0.1094],
  'Young Vic': [51.5032, -0.1067],
  'Donmar Warehouse': [51.5144, -0.1255],
  'Almeida Theatre': [51.5393, -0.1027],
  'Royal Court Theatre': [51.4925, -0.1567],
  'The Bridge Theatre': [51.5049, -0.0777],
  'Barbican Theatre': [51.5201, -0.0937],
  'Shakespeare’s Globe': [51.5081, -0.0972],
  'Sam Wanamaker Playhouse': [51.5079, -0.0976],
  'Hampstead Theatre': [51.5434, -0.1749],
  'Menier Chocolate Factory': [51.5045, -0.0912],
  'Southwark Playhouse': [51.4966, -0.0985],
  'Southwark Playhouse Borough': [51.4966, -0.0985],
  'Southwark Playhouse Elephant': [51.4928, -0.0965],
  'Kiln Theatre': [51.5419, -0.1955],
  'Lyric Hammersmith': [51.493, -0.2245],
  'Hackney Empire': [51.546, -0.056],
  'Arcola Theatre': [51.5468, -0.0745],
  'Bush Theatre': [51.505, -0.2245],
  'Park Theatre': [51.5653, -0.1067],
  'Orange Tree Theatre': [51.4623, -0.3027],
  'Regent’s Park Open Air Theatre': [51.527, -0.153],
  'Kings Head Theatre': [51.5385, -0.1025],
  'The Other Palace': [51.498, -0.1395],
  'Riverside Studios': [51.4888, -0.226],
  'Battersea Arts Centre': [51.4648, -0.1655],
  'Jermyn Street Theatre': [51.5089, -0.135],
  'Union Theatre': [51.5032, -0.1045],
  'Theatre Royal Stratford East': [51.5435, -0.003],
  'Marylebone Theatre': [51.5225, -0.164],
  'Hampton Court Theatre': [51.4036, -0.3378],
  'Sadler’s Wells': [51.5294, -0.1063],
  'Peacock Theatre': [51.5145, -0.1175],
  'London Coliseum': [51.5097, -0.1265],
  'Royal Opera House': [51.5129, -0.1222],
  'Linbury Theatre': [51.5128, -0.1225],
  'Charing Cross Theatre': [51.5077, -0.1236],
  'Arts Theatre': [51.5116, -0.1282],
  'Troubadour Wembley Park Theatre': [51.5585, -0.284],
  'Lightroom': [51.5352, -0.1235],
  'Kenwood House': [51.5713, -0.1675],
  'Somerset House': [51.511, -0.1172],
  // Music and comedy
  'Royal Albert Hall': [51.5009, -0.1774],
  'Royal Festival Hall': [51.5055, -0.1166],
  'Queen Elizabeth Hall': [51.5068, -0.1162],
  'Southbank Centre': [51.5061, -0.1165],
  'Wigmore Hall': [51.5168, -0.149],
  'Barbican Hall': [51.5199, -0.094],
  'Cadogan Hall': [51.4945, -0.1567],
  'The O2': [51.503, 0.0032],
  'indigo at The O2': [51.5027, 0.0028],
  'OVO Arena Wembley': [51.5585, -0.2809],
  'Wembley Stadium': [51.556, -0.2796],
  'Eventim Apollo': [51.491, -0.2247],
  'O2 Academy Brixton': [51.4651, -0.1149],
  'O2 Shepherd’s Bush Empire': [51.5034, -0.2241],
  'Roundhouse': [51.5432, -0.1519],
  'KOKO': [51.535, -0.1381],
  'Alexandra Palace': [51.5942, -0.13],
  'Union Chapel': [51.544, -0.1025],
  'Ronnie Scott’s': [51.5134, -0.1317],
  'Soho Theatre': [51.5155, -0.134],
  'The Comedy Store': [51.51, -0.1316],
  'Top Secret Comedy Club': [51.5157, -0.1235],
  'The Bill Murray': [51.5366, -0.0965],
  'Leicester Square Theatre': [51.5109, -0.1295],
  'Bloomsbury Theatre': [51.5247, -0.1335],
  'Troxy': [51.5127, -0.0465],
  'Electric Ballroom': [51.5395, -0.1428],
  'Scala': [51.5307, -0.1197],
  'The Clapham Grand': [51.4614, -0.1645],
  'Bush Hall': [51.5058, -0.229],
  'BST Hyde Park': [51.5072, -0.163],
  'Tottenham Hotspur Stadium': [51.6043, -0.0664],
  'The Tommyfield': [51.4876, -0.1103],
}

/** Neighbourhoods, for venues logged only by area ("Peckham", "a church in Denmark Hill"). Shown as approximate. */
const AREAS: Record<string, LatLng> = {
  'Covent Garden': [51.5118, -0.1226],
  Soho: [51.5136, -0.1365],
  'South Bank': [51.5055, -0.1145],
  Southwark: [51.5035, -0.09],
  Islington: [51.538, -0.103],
  Camden: [51.539, -0.1426],
  "King's Cross": [51.5308, -0.1238],
  Shoreditch: [51.5265, -0.078],
  Hackney: [51.545, -0.0553],
  Dalston: [51.546, -0.075],
  Stratford: [51.5416, -0.0034],
  Greenwich: [51.4826, -0.0077],
  Peckham: [51.474, -0.069],
  'Denmark Hill': [51.4685, -0.0895],
  Brixton: [51.4613, -0.1156],
  Clapham: [51.462, -0.138],
  Battersea: [51.4745, -0.155],
  Kennington: [51.488, -0.106],
  Vauxhall: [51.4861, -0.1253],
  Chelsea: [51.4875, -0.1687],
  Kensington: [51.4991, -0.1938],
  Hammersmith: [51.4927, -0.224],
  "Shepherd's Bush": [51.5045, -0.2185],
  Richmond: [51.4613, -0.3037],
  Wimbledon: [51.4214, -0.2064],
  Hampstead: [51.556, -0.178],
  Wembley: [51.5588, -0.2817],
  Bermondsey: [51.4979, -0.0637],
  Deptford: [51.4781, -0.0262],
  Walthamstow: [51.5831, -0.0199],
  Highbury: [51.5465, -0.103],
  Kilburn: [51.5472, -0.1914],
}

function simple(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '').replace(/^the\s+/, '').replace(/[^a-z0-9@]+/g, ' ').trim()
}

const VENUE_INDEX = new Map(Object.entries(VENUES).map(([name, at]) => [simple(name), at]))
const AREA_INDEX = Object.entries(AREAS).map(([name, at]) => [simple(name), at] as const)

export interface Place {
  at: LatLng
  /** True when only the neighbourhood is known. */
  approximate: boolean
}

/** Where a venue is, or null if it isn't known. */
export function locate(venue: string): Place | null {
  const k = simple(venue)
  if (!k) return null
  const exact = VENUE_INDEX.get(k)
  if (exact) return { at: exact, approximate: false }
  const area = AREA_INDEX.find(([a]) => new RegExp(`(^| )${a}( |$)`).test(k))
  return area ? { at: area[1], approximate: true } : null
}

/** A venue she's been to, placed on the map. */
export interface MapVenue extends Grouped {
  at: LatLng
  approximate: boolean
}

/** Her venues split into those that can be mapped (most visited first) and those that can't. */
export function mapVenues(visits: Visit[]): { placed: MapVenue[]; unplaced: Grouped[] } {
  const placed: MapVenue[] = []
  const unplaced: Grouped[] = []
  for (const g of byVenue(visits)) {
    const p = locate(g.name)
    if (p) placed.push({ ...g, ...p })
    else unplaced.push(g)
  }
  return { placed, unplaced }
}

export interface Bounds {
  south: number
  west: number
  north: number
  east: number
}

/** The box around some points, padded by a fraction of its size, and never smaller than `minSpan` degrees of latitude. */
export function boundsOf(points: LatLng[], pad = 0.12, minSpan = 0.012): Bounds | null {
  if (!points.length) return null
  let south = Infinity, north = -Infinity, west = Infinity, east = -Infinity
  for (const [lat, lng] of points) {
    south = Math.min(south, lat)
    north = Math.max(north, lat)
    west = Math.min(west, lng)
    east = Math.max(east, lng)
  }
  const midLat = (south + north) / 2
  const midLng = (west + east) / 2
  const k = Math.cos((midLat * Math.PI) / 180)
  const latSpan = Math.max(north - south, minSpan) * (1 + 2 * pad)
  const lngSpan = Math.max(east - west, minSpan / k) * (1 + 2 * pad)
  return { south: midLat - latSpan / 2, north: midLat + latSpan / 2, west: midLng - lngSpan / 2, east: midLng + lngSpan / 2 }
}

/** Theatreland: the West End, from Victoria to the Barbican and across the river to the South Bank. */
export const THEATRELAND: Bounds = { south: 51.495, north: 51.521, west: -0.146, east: -0.074 }

/** Is the point inside the box? */
export const inside = (b: Bounds, [lat, lng]: LatLng) => lat >= b.south && lat <= b.north && lng >= b.west && lng <= b.east

/**
 * A flat projection of a box onto a width × height drawing, keeping London's proportions
 * (a degree of longitude is about 0.62 of a degree of latitude here). The box is widened or
 * heightened to fit the drawing's shape.
 */
export function projector(b: Bounds, width: number, height: number) {
  const k = Math.cos((((b.south + b.north) / 2) * Math.PI) / 180)
  let latSpan = b.north - b.south
  let lngSpan = (b.east - b.west) * k
  if (lngSpan / latSpan > width / height) latSpan = (lngSpan * height) / width
  else lngSpan = (latSpan * width) / height
  const midLat = (b.south + b.north) / 2
  const midLng = (b.west + b.east) / 2
  const scale = width / lngSpan
  return {
    /** Drawing units per degree of latitude. */
    scale,
    project: ([lat, lng]: LatLng): [number, number] => [width / 2 + (lng - midLng) * k * scale, height / 2 - (lat - midLat) * scale],
  }
}

/**
 * Landmarks for the illustrated map. The Thames runs west to east from Hampton Court to Woolwich;
 * parks are drawn as soft ovals.
 */
export const THAMES: LatLng[] = [
  [51.4036, -0.3378], [51.4115, -0.308], [51.429, -0.322], [51.445, -0.325], [51.459, -0.307], [51.4705, -0.296],
  [51.487, -0.288], [51.481, -0.273], [51.468, -0.265], [51.472, -0.253], [51.487, -0.247], [51.4882, -0.2302],
  [51.475, -0.222], [51.4668, -0.2131], [51.4654, -0.1882], [51.473, -0.18], [51.4818, -0.1716], [51.4827, -0.1665],
  [51.4846, -0.1497], [51.484, -0.144], [51.4881, -0.1271], [51.4944, -0.1236], [51.5008, -0.1219], [51.506, -0.12],
  [51.5088, -0.1168], [51.5098, -0.1043], [51.5096, -0.0985], [51.5087, -0.0941], [51.5079, -0.0877], [51.5055, -0.0754],
  [51.505, -0.064], [51.504, -0.055], [51.5055, -0.045], [51.5085, -0.035], [51.505, -0.028], [51.495, -0.026],
  [51.487, -0.02], [51.485, -0.01], [51.488, -0.002], [51.497, -0.003], [51.5075, -0.006], [51.508, 0.004],
  [51.498, 0.015], [51.492, 0.02], [51.495, 0.06], [51.505, 0.11],
]

export const PARKS: { name: string; at: LatLng; rx: number; ry: number; label?: boolean }[] = [
  // rx, ry: half-width in degrees of longitude, half-height in degrees of latitude.
  { name: 'Hyde Park', at: [51.5073, -0.17], rx: 0.018, ry: 0.005, label: true },
  { name: 'Regent’s Park', at: [51.527, -0.1545], rx: 0.01, ry: 0.0065, label: true },
  { name: 'Hampstead Heath', at: [51.5615, -0.163], rx: 0.012, ry: 0.0075, label: true },
  { name: 'Battersea Park', at: [51.4795, -0.1565], rx: 0.006, ry: 0.0028 },
  { name: 'Green Park', at: [51.5045, -0.1425], rx: 0.004, ry: 0.0025 },
  { name: 'St James’s Park', at: [51.5025, -0.1335], rx: 0.0045, ry: 0.0018 },
  { name: 'Clapham Common', at: [51.4605, -0.1485], rx: 0.0055, ry: 0.0035 },
  { name: 'Victoria Park', at: [51.5365, -0.0395], rx: 0.0085, ry: 0.0035 },
  { name: 'Greenwich Park', at: [51.4769, -0.0005], rx: 0.0055, ry: 0.0035, label: true },
  { name: 'Richmond Park', at: [51.4425, -0.2755], rx: 0.03, ry: 0.016, label: true },
]

/** Neighbourhood names written on the illustrated map. `zoom`: which views show it. */
export const AREA_LABELS: { name: string; at: LatLng; zoom: 'london' | 'theatreland' | 'both' }[] = [
  { name: 'West End', at: [51.5135, -0.1335], zoom: 'london' },
  { name: 'Soho', at: [51.5138, -0.1355], zoom: 'theatreland' },
  { name: 'Covent Garden', at: [51.5131, -0.1238], zoom: 'theatreland' },
  { name: 'South Bank', at: [51.5035, -0.1115], zoom: 'both' },
  { name: 'The City', at: [51.5148, -0.0905], zoom: 'both' },
  { name: 'Westminster', at: [51.4985, -0.1305], zoom: 'theatreland' },
  { name: 'Mayfair', at: [51.5105, -0.1455], zoom: 'theatreland' },
  { name: 'Bankside', at: [51.5062, -0.0975], zoom: 'theatreland' },
  { name: 'Camden', at: [51.5425, -0.158], zoom: 'london' },
  { name: 'Islington', at: [51.5465, -0.094], zoom: 'london' },
  { name: 'Hackney', at: [51.5485, -0.0553], zoom: 'london' },
  { name: 'Hammersmith', at: [51.4955, -0.226], zoom: 'london' },
  { name: 'Brixton', at: [51.459, -0.1156], zoom: 'london' },
  { name: 'Greenwich', at: [51.4805, -0.0177], zoom: 'london' },
  { name: 'Wembley', at: [51.5615, -0.2817], zoom: 'london' },
  { name: 'Stratford', at: [51.5455, -0.0034], zoom: 'london' },
]

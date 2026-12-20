// Turns the OpenStreetMap snapshot into the corridor dataset the app ships.
// Map data (c) OpenStreetMap contributors, ODbL.
import { readFileSync, writeFileSync } from 'node:fs'

const SNAPSHOT = '2026-12-13'
const osm = JSON.parse(readFileSync('data/raw/osm-2026-12-13.json', 'utf8')).elements

// Ikorodu Road BRT corridor, outer end first. Ids are OSM stop objects.
// Ojota has a published fare but no mapped stop in the snapshot.
const STATIONS = [
  ['ikorodu', 'Ikorodu', [671811998]],
  ['agric', 'Agric', [6291068704, 6291068705]],
  ['irawo', 'Irawo', [6291069267, 6291069371]],
  ['mile12', 'Mile 12', [2335292454, 6291069586, 671812228]],
  ['ketu', 'Ketu', [1423114431, 6871106617]],
  ['ojota', 'Ojota', []],
  ['maryland', 'Maryland', [6967418559, 6967418560]],
  ['anthony', 'Anthony', [6967079715, 6967079716]],
  ['obanikoro', 'Obanikoro', [1423114428]],
  ['palmgrove', 'Palmgrove', [1423114427]],
  ['fadeyi', 'Fadeyi', [1423114432, 11535170607]],
  ['barracks', 'Barracks', [1423114429]],
  ['tbs', 'TBS', [671991257]],
]

const at = (e) => [e.lat ?? e.center.lat, e.lon ?? e.center.lon]
const metres = ([a, b], [c, d]) =>
  6371000 * Math.hypot(((a - c) * Math.PI) / 180, (((b - d) * Math.PI) / 180) * Math.cos((a * Math.PI) / 180))
const bridges = osm.filter((e) => e.tags.bridge).map(at)
const crossings = osm.filter((e) => e.tags.highway === 'crossing').map(at)

const stations = STATIONS.map(([id, name, ids]) => {
  const stops = ids.map((i) => {
    const found = osm.find((e) => e.id === i)
    if (!found) throw new Error(`OSM object ${i} missing for ${name}`)
    return at(found)
  })
  const nearest = (list) =>
    stops.length ? Math.round(Math.min(...stops.flatMap((s) => list.map((p) => metres(s, p))))) : null
  return { id, name, position: stops[0] ?? null, footbridgeM: nearest(bridges), crossingM: nearest(crossings) }
})

writeFileSync('src/data/stations.json', JSON.stringify({ snapshot: SNAPSHOT, stations }, null, 2) + '\n')
console.log(stations.map((s) => `${s.name}: bridge ${s.footbridgeM} crossing ${s.crossingM}`).join('\n'))

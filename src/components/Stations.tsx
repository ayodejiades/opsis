import { access, FAR_METRES, SNAPSHOT, stations } from '../lib/transit'
import { Card } from './ui'

const WORDS = { near: 'Footbridge near', far: 'Check first', unknown: 'No data' }
const TONE = { near: 'text-sage', far: 'text-warm', unknown: 'text-muted' }
const show = (m: number | null) => (m === null ? 'No data' : `${m} m`)

export function Stations() {
  return (
    <Card className="space-y-4">
      <h2 className="text-2xl">Can you cross safely at your station?</h2>
      <p className="max-w-prose">
        Straight line distance from each stop to the nearest footbridge and marked crossing mapped in OpenStreetMap on {SNAPSHOT}. Over {FAR_METRES} m is
        marked “Check first”. This is a screening list for site visits, not a survey. A mapped bridge may not span the road you need, and may have no ramp.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-line-strong">
              <th className="py-2 pr-4">Station</th>
              <th className="py-2 pr-4">Footbridge</th>
              <th className="py-2 pr-4">Crossing</th>
              <th className="py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {stations.map((s) => (
              <tr key={s.id} className="border-b border-line">
                <th scope="row" className="py-2 pr-4 font-semibold">{s.name}</th>
                <td className="py-2 pr-4 tabular-nums">{show(s.footbridgeM)}</td>
                <td className="py-2 pr-4 tabular-nums">{show(s.crossingM)}</td>
                <td className={`py-2 font-semibold ${TONE[access(s)]}`}>{WORDS[access(s)]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}

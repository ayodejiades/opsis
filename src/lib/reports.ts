export const KINDS = [
  'No safe crossing',
  'Ramp missing or blocked',
  'Broken or open drain',
  'No light at night',
  'Refused boarding or charged extra',
] as const

export type Report = { station: string; kind: (typeof KINDS)[number]; date: string }

const KEY = 'safestep.reports'

/** Storage can be blocked or hold bad data; either way the app keeps working. */
export function load(): Report[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    if (!Array.isArray(value)) return []
    return value.filter(
      (r): r is Report => typeof r?.station === 'string' && KINDS.includes(r?.kind) && typeof r?.date === 'string',
    )
  } catch {
    return []
  }
}

export function save(reports: Report[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(reports))
    return true
  } catch {
    return false
  }
}

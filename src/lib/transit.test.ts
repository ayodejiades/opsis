import { describe, expect, it } from 'vitest'
import { access, fare, priorities, station, stations, wageShare } from './transit'
import { guide, sms } from './guide'

describe('fares', () => {
  it('uses the published fare in both directions', () => {
    expect(fare('ikorodu', 'tbs')).toBe(960)
    expect(fare('tbs', 'ikorodu')).toBe(960)
  })
  it('never invents a fare', () => {
    expect(fare('agric', 'anthony')).toBeNull()
    expect(guide('agric', 'anthony').join(' ')).toContain('not published')
  })
  it('works out the share of minimum wage', () => {
    expect(wageShare(960)).toBe(60)
  })
})

describe('station access', () => {
  it('flags Mile 12 and does not guess for unmapped Ojota', () => {
    expect(access(station('mile12')!)).toBe('far')
    expect(access(station('ojota')!)).toBe('unknown')
  })
  it('ranks the worst first', () => {
    const d = priorities().map((s) => s.footbridgeM!)
    expect(d).toEqual([...d].sort((a, b) => b - a))
  })
  it('has unique ids', () => {
    expect(new Set(stations.map((s) => s.id)).size).toBe(stations.length)
  })
})

describe('text messages', () => {
  it('answers a trip', () => expect(sms('ikorodu tbs')).toContain('960 naira'))
  it('accepts Mile 12 with a space', () => expect(sms('MILE 12 TBS')).toContain('690 naira'))
  it('answers an access question', () => expect(sms('ACCESS MILE 12')).toContain('footbridge'))
  it('falls back to help', () => {
    expect(sms('hello')).toMatch(/^Send two stations/)
    expect(sms('')).toMatch(/^Send two stations/)
  })
  it('includes reports', () => {
    expect(sms('IKORODU TBS', [{ station: 'tbs', kind: 'No light at night', date: '2026-12-13' }])).toContain('No light at night')
  })
})

it('a travel need adds advice without claiming a ramp', () => {
  const text = guide('ikorodu', 'tbs', [], 'wheelchair').join(' ')
  expect(text).toContain('We do not know which footbridges here have ramps')
})

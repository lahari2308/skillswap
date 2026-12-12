import test from 'node:test'
import assert from 'node:assert/strict'
import { localDateStr, localTimeStr, isFutureLocal, startsInLabel, minutesUntil } from '../src/lib/dates.js'

test('"today" is correct in India between 12 AM and 5:30 AM (the old UTC bug)', () => {
  const moment = new Date('2026-11-24T20:00:00Z')                 // 1:30 AM on 25 Nov in India
  assert.equal(moment.toISOString().slice(0, 10), '2026-11-24')   // what the OLD code showed: wrong
  assert.equal(localDateStr(moment, 'Asia/Kolkata'), '2026-11-25') // correct
  assert.equal(localTimeStr(moment, 'Asia/Kolkata'), '01:30')
})

test('same moment, different time zones', () => {
  const moment = new Date('2026-11-25T04:00:00Z')
  assert.equal(localTimeStr(moment, 'Asia/Kolkata'), '09:30')
  assert.equal(localTimeStr(moment, 'America/New_York'), '23:00')
  assert.equal(localDateStr(moment, 'America/New_York'), '2026-11-24')
})

test('isFutureLocal compares in the browser zone', () => {
  const now = new Date(2026, 10, 24, 10, 0, 0)
  assert.equal(isFutureLocal('2026-11-24', '10:30', now), true)
  assert.equal(isFutureLocal('2026-11-24', '09:59', now), false)
})

test('labels', () => {
  assert.equal(startsInLabel(12), 'in 12 min')
  assert.equal(startsInLabel(125), 'in 2 h 5 min')
  assert.equal(startsInLabel(0), 'starting now')
  assert.equal(startsInLabel(-5), 'started 5 min ago')
  assert.equal(minutesUntil('2026-11-24T10:30:00Z', new Date('2026-11-24T10:00:00Z').getTime()), 30)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { mapSession, needsMyAnswer, startingSoon, canCompleteNow } from '../src/lib/sessionModel.js'

const row = { id: 's1', title: 'Java basics', creator_id: 'A', partner_id: 'B', starts_at: '2026-11-25T04:00:00Z', time_zone: 'Asia/Kolkata',
  duration_minutes: 60, session_date: '2026-11-25', session_time: '09:30:00', status: 'upcoming', meeting_type: 'online', confirmed: false, proposed_by: 'A', meet_url: null }

test('mapSession shows the other person and the exact moment', () => {
  const asA = mapSession(row, 'A'); const asB = mapSession(row, 'B')
  assert.equal(asA.partnerId, 'B'); assert.equal(asB.partnerId, 'A')
  assert.equal(asA.startsAt, '2026-11-25T04:00:00.000Z')
  assert.equal(asA.proposedByMe, true); assert.equal(asB.proposedByMe, false)
  assert.equal(asA.meetUrl, '')
})

test('old rows without starts_at still work', () => {
  const s = mapSession({ ...row, starts_at: null }, 'A')
  assert.ok(!Number.isNaN(new Date(s.startsAt).getTime()))
})

test('needsMyAnswer: only the other person answers', () => {
  assert.equal(needsMyAnswer(mapSession(row, 'B')), true)
  assert.equal(needsMyAnswer(mapSession(row, 'A')), false)
  assert.equal(needsMyAnswer(mapSession({ ...row, confirmed: true }, 'B')), false)
})

test('startingSoon only lists confirmed sessions in the window or still running', () => {
  const now = new Date('2026-11-25T03:40:00Z').getTime()          // 20 min before
  const confirmed = mapSession({ ...row, confirmed: true }, 'A')
  assert.equal(startingSoon([confirmed], now).length, 1)
  assert.equal(startingSoon([mapSession(row, 'A')], now).length, 0)                        // not confirmed
  assert.equal(startingSoon([confirmed], new Date('2026-11-25T01:00:00Z').getTime()).length, 0) // 3 hours early
  assert.equal(startingSoon([confirmed], new Date('2026-11-25T04:30:00Z').getTime()).length, 1) // running
  assert.equal(startingSoon([confirmed], new Date('2026-11-25T05:30:00Z').getTime()).length, 0) // over
})

test('canCompleteNow matches the database rule (10 minutes before the start)', () => {
  const s = mapSession({ ...row, confirmed: true }, 'A')
  assert.equal(canCompleteNow(s, new Date('2026-11-25T03:49:00Z').getTime()), false)
  assert.equal(canCompleteNow(s, new Date('2026-11-25T03:50:00Z').getTime()), true)
})

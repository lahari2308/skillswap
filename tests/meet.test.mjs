import test from 'node:test'
import assert from 'node:assert/strict'
import { isValidMeetUrl, normalizeMeetUrl, explainMeetFailure } from '../src/lib/googleMeet.js'
import { googleCalendarUrl, buildIcs } from '../src/lib/calendarLinks.js'

test('Meet link validation', () => {
  assert.equal(isValidMeetUrl('https://meet.google.com/abc-defg-hij'), true)
  assert.equal(isValidMeetUrl('https://meet.google.com/abc-defg-hij/'), false)
  assert.equal(isValidMeetUrl('https://evil.example/abc-defg-hij'), false)
  assert.equal(isValidMeetUrl('http://meet.google.com/abc-defg-hij'), false)
  assert.equal(isValidMeetUrl(''), false)
})

test('normalizeMeetUrl cleans what people paste', () => {
  assert.equal(normalizeMeetUrl('meet.google.com/ABC-defg-hij?authuser=0'), 'https://meet.google.com/abc-defg-hij')
  assert.equal(normalizeMeetUrl('  https://meet.google.com/abc-defg-hij/  '), 'https://meet.google.com/abc-defg-hij')
  assert.equal(normalizeMeetUrl('https://meet.google.com.evil.com/abc-defg-hij'), '')
  assert.equal(normalizeMeetUrl('https://zoom.us/j/123'), '')
  assert.equal(normalizeMeetUrl('hello'), '')
})

test('Google errors become clear instructions', () => {
  assert.equal(explainMeetFailure(403, { error: { message: 'Google Meet REST API has not been used in project 123 before or it is disabled.' } }).code, 'api_disabled')
  assert.equal(explainMeetFailure(403, { error: { message: 'nope' } }).code, 'forbidden')
  assert.equal(explainMeetFailure(401, {}).code, 'auth')
  assert.equal(explainMeetFailure(429, {}).code, 'rate_limit')
  assert.equal(explainMeetFailure(500, { error: { message: 'boom' } }).message, 'boom')
})

test('calendar link and .ics', () => {
  const url = googleCalendarUrl({ title: 'SkillSwap: Java', startsAt: '2026-11-25T04:00:00Z', minutes: 90, details: 'x', location: 'https://meet.google.com/abc-defg-hij' })
  assert.match(url, /^https:\/\/calendar\.google\.com\/calendar\/render\?/)
  assert.match(decodeURIComponent(url), /dates=20261125T040000Z\/20261125T053000Z/)
  const ics = buildIcs({ uid: 'u1', title: 'A, B; C', startsAt: '2026-11-25T04:00:00Z', minutes: 60, details: 'line1\nline2' })
  assert.match(ics, /DTSTART:20261125T040000Z/)
  assert.match(ics, /DTEND:20261125T050000Z/)
  assert.match(ics, /SUMMARY:A\\, B\\; C/)
  assert.match(ics, /DESCRIPTION:line1\\nline2/)
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'))
  assert.ok(ics.split('\r\n').every((l) => l.length <= 75))
})

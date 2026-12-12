import test from 'node:test'
import assert from 'node:assert/strict'
import { describeNotification, notificationGroup } from '../src/lib/notifications.js'
import { friendly, friendlyAuth } from '../src/lib/errors.js'
import { validatePassword } from '../src/lib/passwordRules.js'

const base = { id: 'n1', read: false, created_at: '2026-11-24T10:00:00Z', body: '', link: '/app/requests' }

test('every notification type has readable text', () => {
  const types = ['request_received', 'request_accepted', 'request_rejected', 'session_proposed', 'session_changed', 'session_confirmed',
    'session_cancelled', 'session_completed', 'meet_link_added', 'session_reminder', 'message_received', 'review_received', 'system_test']
  for (const type of types) {
    const { title, body } = describeNotification({ ...base, type, data: { actor_name: 'Asha', title: 'Java basics', starts_at: '2026-11-25T04:00:00Z', offered: 'Java', requested: 'UI/UX', stars: 5, count: 1 } })
    assert.ok(title.length > 3, type)
    assert.ok(typeof body === 'string', type)
  }
})

test('texts mention the right people and things', () => {
  const r = describeNotification({ ...base, type: 'request_received', data: { actor_name: 'Asha', offered: 'Java', requested: 'UI/UX' } })
  assert.match(r.body, /Asha.*Java.*UI\/UX/)
  const m = describeNotification({ ...base, type: 'message_received', body: 'hi there', data: { actor_name: 'Asha', count: 3 } })
  assert.match(m.title, /3 new messages from Asha/); assert.equal(m.body, 'hi there')
  assert.equal(describeNotification({ ...base, type: 'brand_new', title: 'T', body: 'B', data: {} }).title, 'T')
})

test('groups', () => {
  assert.equal(notificationGroup('request_received'), 'request'); assert.equal(notificationGroup('meet_link_added'), 'session')
  assert.equal(notificationGroup('message_received'), 'message'); assert.equal(notificationGroup('review_received'), 'review')
})

test('friendly errors', () => {
  assert.match(friendly({ message: 'Failed to fetch' }), /Cannot reach the server/)
  assert.equal(friendly({ code: 'P0001', message: 'You or your partner already have a session at that time.' }), 'You or your partner already have a session at that time.')
  assert.match(friendly({ code: '42P01', message: 'relation "notifications" does not exist' }), /migration/)
  assert.match(friendlyAuth('email rate limit exceeded'), /Too many emails/)
  assert.equal(friendlyAuth('Invalid login credentials'), 'Wrong email or password.')
})

test('password rules still work', () => {
  assert.equal(validatePassword('Abcdef1!'), '')
  assert.match(validatePassword('abc'), /needs/)
  assert.match(validatePassword('Abcdef1! x'), /spaces/)
})

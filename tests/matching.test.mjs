import test from 'node:test'
import assert from 'node:assert/strict'
import { scoreMatch, getMatches } from '../src/lib/matching.js'

const me = { id: 'me', college: 'RVCE', mode: 'Online', days: ['Mon', 'Wed'], slots: ['Evening (5-9)'],
  teach: [{ skill: 'Java', level: 'Advanced' }], learn: ['UI/UX', 'Figma'] }
const swap = { id: 'u1', name: 'Asha', college: 'RVCE', mode: 'Both', days: ['Mon', 'Wed', 'Fri'], slots: ['Evening (5-9)'],
  teach: [{ skill: 'UI/UX', level: 'Advanced' }], learn: ['Java'] }
const oneWay = { id: 'u2', name: 'Ben', college: 'BMS', mode: 'Online', days: ['Tue'], slots: ['Morning (6-12)'],
  teach: [{ skill: 'Figma', level: 'Beginner' }], learn: ['Calculus'] }
const nothing = { id: 'u3', name: 'Cy', college: 'BMS', mode: 'Online', days: ['Mon', 'Wed'], slots: ['Evening (5-9)'],
  teach: [{ skill: 'Calculus', level: 'Advanced' }], learn: ['Physics'] }

test('scores are deterministic (no randomness, not based on name length)', () => {
  const a = scoreMatch(me, swap).score
  for (let i = 0; i < 20; i += 1) assert.equal(scoreMatch(me, swap).score, a)
  assert.equal(scoreMatch(me, { ...swap, name: 'A very long name indeed' }).score, a)
})

test('a two-way swap beats a one-way offer, which beats no overlap', () => {
  const s1 = scoreMatch(me, swap); const s2 = scoreMatch(me, oneWay); const s3 = scoreMatch(me, nothing)
  assert.ok(s1.score > s2.score && s2.score > s3.score, `${s1.score} > ${s2.score} > ${s3.score}`)
  assert.deepEqual(s1.theyTeachMe, ['UI/UX']); assert.deepEqual(s1.iTeachThem, ['Java'])
  assert.ok(s3.score <= 25)
  assert.ok(s1.score <= 100 && s3.score >= 0)
})

test('getMatches ranks, and hides blocked and non-discoverable people', () => {
  const list = [oneWay, swap, nothing, { ...swap, id: 'u4', name: 'Hidden', discoverable: false }]
  const ranked = getMatches(me, list, ['u3'])
  assert.deepEqual(ranked.map((m) => m.user.id), ['u1', 'u2'])
})

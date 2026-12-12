import { DEMO_USERS } from '../data/demoUsers.js'

// REAL match scoring (no randomness). The same two people always get the same score.
//
//   up to 60  skills   30 for "they teach what I want to learn" + 30 for "I teach what they want to learn"
//   +15       swap     bonus when BOTH directions work (a true skill exchange)
//   up to 15  schedule shared days (6) + shared time slots (4) + compatible Online/Offline mode (5)
//   +5        college  same college
//
// With no skill overlap at all the score is capped at 25, so someone who merely shares free time is not called a match.

const skillOf = (x) => (typeof x === 'string' ? x : x?.skill)
const norm = (s) => String(s || '').trim().toLowerCase()
const overlap = (a, b) => a.filter((x) => b.some((y) => norm(y) === norm(x)))

export function scoreMatch(me, other) {
  const myTeach = (me?.teach || []).map(skillOf).filter(Boolean)
  const myLearn = (me?.learn || []).map(skillOf).filter(Boolean)
  const theirTeach = (other?.teach || []).map(skillOf).filter(Boolean)
  const theirLearn = (other?.learn || []).map(skillOf).filter(Boolean)

  const theyTeachMe = overlap(theirTeach, myLearn)
  const iTeachThem = overlap(myTeach, theirLearn)

  // Satisfying up to 3 of someone's wishes counts as "fully", so long wish lists are not unfairly penalised.
  const wantFit = myLearn.length ? Math.min(1, theyTeachMe.length / Math.min(myLearn.length, 3)) : 0
  const giveFit = theirLearn.length ? Math.min(1, iTeachThem.length / Math.min(theirLearn.length, 3)) : 0
  const skillPts = Math.round(30 * wantFit + 30 * giveFit)
  const swapPts = theyTeachMe.length && iTeachThem.length ? 15 : 0

  const sharedDays = overlap(me?.days || [], other?.days || [])
  const sharedSlots = overlap(me?.slots || [], other?.slots || [])
  const modeOk = me?.mode === 'Both' || other?.mode === 'Both' || me?.mode === other?.mode
  const schedulePts = Math.min(6, sharedDays.length * 2) + Math.min(4, sharedSlots.length * 2) + (modeOk ? 5 : 0)

  const sameCollege = !!me?.college && norm(me.college) === norm(other?.college)
  let score = skillPts + swapPts + schedulePts + (sameCollege ? 5 : 0)
  if (!theyTeachMe.length && !iTeachThem.length) score = Math.min(score, 25)
  score = Math.max(0, Math.min(100, score))

  return { user: other, score, theyTeachMe, iTeachThem, sharedDays, sharedSlots, modeOk, sameCollege }
}

/**
 * Everyone else ranked by score, best first.
 * People who switched "Show me in Explore and Matches" off, and anyone in `hiddenIds` (blocked), are left out.
 */
export function getMatches(profile, users = DEMO_USERS, hiddenIds = []) {
  return users
    .filter((u) => u.id !== profile?.id && u.discoverable !== false && !hiddenIds.includes(u.id))
    .map((u) => scoreMatch(profile, u))
    .sort((a, b) => b.score - a.score || String(a.user.name).localeCompare(String(b.user.name)))
}

export function profileCompletion(p) {
  if (!p) return 0
  const checks = [p.photo, p.name, p.college, p.dept, p.year, p.bio, p.teach?.length, p.learn?.length, p.days?.length, p.slots?.length]
  return Math.round((checks.filter(Boolean).length / checks.length) * 100)
}

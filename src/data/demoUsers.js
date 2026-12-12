// LIVE STUDENT STORE (file name kept so existing imports keep working).
// AppContext fills these from Supabase after login. There is no demo data any more.

export const DEMO_USERS = []   // other students (not you). Filled by setUsers()
export const GROUPS = []       // discussion groups. Filled by setGroups()

const byId = new Map()

export function setUsers(list, myId) {
  byId.clear()
  list.forEach((u) => byId.set(u.id, u))
  DEMO_USERS.length = 0
  DEMO_USERS.push(...list.filter((u) => u.id !== myId))
}
// Adds or replaces ONE student (used when a profile changes live).
export function upsertUser(profile, myId) {
  byId.set(profile.id, profile)
  const i = DEMO_USERS.findIndex((u) => u.id === profile.id)
  if (profile.id === myId) return
  if (i >= 0) DEMO_USERS[i] = profile
  else DEMO_USERS.push(profile)
}
export function setGroups(list) {
  GROUPS.length = 0
  GROUPS.push(...list)
}
// Safe lookup: returns a placeholder instead of crashing if a student is missing.
export const getUser = (id) =>
  byId.get(id) || { id, name: 'Unknown student', college: '', dept: '', year: '', mode: 'Online', bio: '', teach: [], learn: [], days: [], slots: [] }

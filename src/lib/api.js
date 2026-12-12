// All database calls live here. Pages never talk to Supabase directly.
import { supabase } from './supabaseClient.js'

// Throw if Supabase returned an error, otherwise give back the data.
const check = ({ data, error }) => { if (error) throw error; return data }

// ---------- profiles ----------
export const toProfile = (r) => ({
  id: r.id, name: r.name, college: r.college, dept: r.dept, year: r.year, bio: r.bio || '',
  photo: r.photo_url || '', mode: r.mode, days: r.days || [], slots: r.slots || [],
  duration: r.duration, learnLevel: r.learn_level, teach: r.teach || [], learn: r.learn || [],
  discoverable: r.discoverable !== false,
  notifyPrefs: { requests: true, messages: true, sessions: true, ...(r.notify_prefs || {}) },
})
const toRow = (id, p) => ({
  id, name: p.name.trim(), college: p.college.trim(), dept: p.dept.trim(), year: p.year, bio: p.bio.trim(),
  photo_url: p.photo || null, mode: p.mode, days: p.days, slots: p.slots, duration: p.duration,
  learn_level: p.learnLevel || 'Beginner', teach: p.teach, learn: p.learn,
})
export const fetchProfile = async (id) => {
  const row = check(await supabase.from('profiles').select('*').eq('id', id).maybeSingle())
  return row ? toProfile(row) : null
}
// Supabase returns at most 1000 rows per request, so students are loaded in pages of 500 until none are left.
export async function fetchAllProfiles() {
  const all = []
  for (let from = 0; ; from += 500) {
    const rows = check(await supabase.from('profiles').select('*').order('created_at').order('id').range(from, from + 499))
    all.push(...rows)
    if (rows.length < 500) break
  }
  return all
}
export const upsertProfile = async (id, p) =>
  toProfile(check(await supabase.from('profiles').upsert(toRow(id, p)).select().single()))
// Small settings that are saved on their own (Privacy & Notifications tabs).
export const updateProfileSettings = async (id, patch) =>
  toProfile(check(await supabase.from('profiles').update(patch).eq('id', id).select().single()))

// Upload a photo (data URL from the file picker) to Storage and return its public link.
export async function uploadAvatar(userId, dataUrl) {
  const blob = await (await fetch(dataUrl)).blob()
  const path = `${userId}/avatar`            // folder name must equal the user id (see storage policy)
  check(await supabase.storage.from('avatars').upload(path, blob, { upsert: true, contentType: blob.type }))
  const { data } = supabase.storage.from('avatars').getPublicUrl(path)
  return `${data.publicUrl}?v=${Date.now()}`  // ?v= forces browsers to show the new photo
}
export const removeAvatar = async (userId) => { await supabase.storage.from('avatars').remove([`${userId}/avatar`]) }

// ---------- exchange requests ----------
export const fetchRequests = async () => check(await supabase.from('exchange_requests').select('*').order('created_at', { ascending: false }))
export const insertRequest = async (row) => check(await supabase.from('exchange_requests').insert(row))
export async function updateRequestStatus(id, status) {
  const rows = check(await supabase.from('exchange_requests').update({ status }).eq('id', id).select('id'))
  if (!rows?.length) throw new Error('Could not update that request. It may have been removed.')
}

// ---------- messages ----------
// The latest 500 messages (oldest first on screen). Older history stays in the database.
export async function fetchMessages() {
  const rows = check(await supabase.from('messages').select('*').order('created_at', { ascending: false }).limit(500))
  return rows.reverse()
}
export const insertMessage = async (row) => check(await supabase.from('messages').insert(row))
export const markMessagesRead = async (me, other) =>
  check(await supabase.from('messages').update({ read: true }).eq('receiver_id', me).eq('sender_id', other).eq('read', false))

// ---------- sessions ----------
export const fetchSessions = async () => check(await supabase.from('sessions').select('*').order('starts_at', { ascending: true }))
export const insertSession = async (row) => check(await supabase.from('sessions').insert(row))
// A silent "0 rows changed" (blocked by a rule) is turned into a clear error instead of looking like success.
export async function updateSession(id, patch) {
  const rows = check(await supabase.from('sessions').update(patch).eq('id', id).select('id'))
  if (!rows?.length) throw new Error('Could not update that session. It may have been removed or you are not part of it.')
}

// ---------- community ----------
// Posts come in pages. Likes and comments are fetched only for the posts on screen.
export async function fetchPosts(limit = 20) {
  const posts = check(await supabase.from('posts').select('*').order('created_at', { ascending: false }).limit(limit))
  const ids = posts.map((p) => p.id)
  if (!ids.length) return { posts, likes: [], comments: [] }
  const [likes, comments] = await Promise.all([
    supabase.from('post_likes').select('*').in('post_id', ids).then(check),
    supabase.from('post_comments').select('*').in('post_id', ids).order('created_at', { ascending: true }).then(check),
  ])
  return { posts, likes, comments }
}
export const insertPost = async (row) => check(await supabase.from('posts').insert(row))
export const setLike = async (postId, userId, liked) => liked
  ? check(await supabase.from('post_likes').insert({ post_id: postId, user_id: userId }))
  : check(await supabase.from('post_likes').delete().eq('post_id', postId).eq('user_id', userId))
export const insertComment = async (row) => check(await supabase.from('post_comments').insert(row))

export const fetchGroups = async () => check(await supabase.from('groups').select('*, group_members(count)'))
export const fetchMyGroups = async (userId) => check(await supabase.from('group_members').select('group_id').eq('user_id', userId))
export const joinGroup = async (groupId, userId) => check(await supabase.from('group_members').insert({ group_id: groupId, user_id: userId }))
export const leaveGroup = async (groupId, userId) => check(await supabase.from('group_members').delete().eq('group_id', groupId).eq('user_id', userId))

// ---------- reviews + progress ----------
export const fetchRatingStats = async () => check(await supabase.from('rating_stats').select('*'))
export const fetchMyReviews = async (me) => check(await supabase.from('reviews').select('session_id').eq('reviewer_id', me))
export const insertReview = async (row) => check(await supabase.from('reviews').insert(row))
export const fetchProgress = async (userId) => check(await supabase.from('skill_progress').select('skill, progress').eq('user_id', userId))
export const upsertProgress = async (userId, skill, progress) =>
  check(await supabase.from('skill_progress').upsert({ user_id: userId, skill, progress }, { onConflict: 'user_id,skill' }))

// ---------- notifications ----------
export const fetchNotifications = async (limit = 30) =>
  check(await supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(limit))
export async function countUnreadNotifications() {
  const { count, error } = await supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('read', false)
  if (error) throw error
  return count || 0
}
export const markNotificationsRead = async (ids) =>
  (ids.length ? check(await supabase.from('notifications').update({ read: true }).in('id', ids)) : null)
export const markAllNotificationsRead = async () =>
  check(await supabase.from('notifications').update({ read: true }).eq('read', false))
export const markNotificationsReadFrom = async (actorId, type) =>
  check(await supabase.from('notifications').update({ read: true }).eq('actor_id', actorId).eq('type', type).eq('read', false))
export const sendTestNotification = async () => check(await supabase.rpc('notify_self_test'))

// ---------- safety: block, report, delete account ----------
export const fetchBlocks = async () => check(await supabase.from('blocks').select('blocked_id'))
export const blockUser = async (targetId) => check(await supabase.rpc('block_user', { target: targetId }))
export const unblockUser = async (targetId) => check(await supabase.from('blocks').delete().eq('blocked_id', targetId))
export const reportUser = async (row) => check(await supabase.from('reports').insert(row))
export const deleteMyAccount = async () => check(await supabase.rpc('delete_my_account'))

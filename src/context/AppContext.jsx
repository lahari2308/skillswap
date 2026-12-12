import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import useLocalStorage from '../hooks/useLocalStorage.js'
import useAuth from '../hooks/useAuth.js'
import { supabase } from '../lib/supabaseClient.js'
import * as api from '../lib/api.js'
import { setUsers, setGroups, upsertUser, getUser } from '../data/demoUsers.js'
import { friendly } from '../lib/errors.js'
import { userTimeZone } from '../lib/dates.js'
import { mapSession, needsMyAnswer } from '../lib/sessionModel.js'
import { scoreMatch } from '../lib/matching.js'
import { describeNotification, showBrowserAlert } from '../lib/notifications.js'

const AppContext = createContext(null)
export const useApp = () => useContext(AppContext)

const fmtTime = (iso) => {
  const d = new Date(iso)
  return d.toDateString() === new Date().toDateString()
    ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString([], { day: 'numeric', month: 'short' })
}

const POSTS_PAGE = 20
const NOTIFS_PAGE = 30

/**
 * Loads everything from Supabase, keeps it fresh with LIVE updates (Supabase Realtime), and exposes it to the pages.
 *
 *  - Requests, sessions, messages, ratings, notifications and new students update on screen the moment they change,
 *    with no refresh. If the connection drops, everything is re-loaded when it comes back or when the tab is opened again.
 *  - Session actions (propose, confirm, cancel, complete...) wait for the database to say "yes" before the screen moves on.
 */
export function AppProvider({ children }) {
  const { user, profile } = useAuth()
  const me = user?.id
  const hasProfile = !!profile

  const [ready, setReady] = useState(false)
  const [live, setLive] = useState(false)               // true while the live connection is open
  const [usersVersion, setUsersVersion] = useState(0)   // bumps when the student list changes
  const [requests, setRequests] = useState([])
  const [rawMessages, setRawMessages] = useState([])
  const [sessions, setSessions] = useState([])
  const [posts, setPostsState] = useState([])
  const [hasMorePosts, setHasMorePosts] = useState(false)
  const [joinedGroups, setJoinedState] = useState([])
  const [progress, setProgressState] = useState({})
  const [ratingStats, setRatingStats] = useState({})    // { userId: { avg, count } }
  const [reviewedSessions, setReviewedSessions] = useState([])
  const [notifications, setNotifications] = useState([])
  const [hasMoreNotifications, setHasMoreNotifications] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [blockedIds, setBlockedIds] = useState([])
  const [viewed, setViewed] = useLocalStorage('ss_viewed', [])   // recently viewed stays local
  const [toasts, setToasts] = useState([])

  // Refs always hold the latest value (used inside timers and live-event handlers)
  const postsRef = useRef([]); postsRef.current = posts
  const progressRef = useRef({}); progressRef.current = progress
  const joinedRef = useRef([]); joinedRef.current = joinedGroups
  const rawMessagesRef = useRef([]); rawMessagesRef.current = rawMessages
  const readyRef = useRef(false); readyRef.current = ready
  const postsLimit = useRef(POSTS_PAGE)
  const notifsLimit = useRef(NOTIFS_PAGE)
  const activeChat = useRef(null)                        // whose chat is open right now
  const seenNotifs = useRef(new Set())                   // so one notification is announced only once
  const loadersRef = useRef({})

  const toast = useCallback((message, type = 'success', ms = 3200) => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, message, type }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), ms)
  }, [])

  // ---------- loaders (database -> frontend shape) ----------
  const loadRequests = useCallback(async () => {
    const rows = await api.fetchRequests()
    setRequests(rows.map((r) => {
      const sent = r.from_user === me
      return { id: r.id, userId: sent ? r.to_user : r.from_user, direction: sent ? 'sent' : 'incoming',
        offered: r.offered_skill, requested: r.requested_skill, status: r.status }
    }))
  }, [me])
  const loadMessages = useCallback(async () => setRawMessages(await api.fetchMessages()), [])
  const loadSessions = useCallback(async () => setSessions((await api.fetchSessions()).map((s) => mapSession(s, me))), [me])
  const loadPosts = useCallback(async () => {
    const limit = postsLimit.current
    const { posts: rows, likes, comments } = await api.fetchPosts(limit)
    setHasMorePosts(rows.length >= limit)
    setPostsState(rows.map((p) => ({
      id: p.id, userId: p.author_id === me ? 'me' : p.author_id, type: p.type, category: p.category, text: p.body,
      likes: likes.filter((l) => l.post_id === p.id).length,
      liked: likes.some((l) => l.post_id === p.id && l.user_id === me),
      comments: comments.filter((c) => c.post_id === p.id).map((c) => ({ by: getUser(c.author_id).name, text: c.body })),
    })))
  }, [me])
  const loadMorePosts = async () => { postsLimit.current += POSTS_PAGE; try { await loadPosts() } catch (e) { toast(friendly(e), 'error') } }
  const loadRatings = useCallback(async () => {
    const [stats, mine] = await Promise.all([api.fetchRatingStats(), api.fetchMyReviews(me)])
    setRatingStats(Object.fromEntries(stats.map((r) => [r.user_id, { avg: Number(r.avg_stars), count: r.review_count }])))
    setReviewedSessions(mine.map((r) => r.session_id))
  }, [me])
  const loadProgress = useCallback(async () => {
    const rows = await api.fetchProgress(me)
    setProgressState(Object.fromEntries(rows.map((r) => [r.skill, r.progress])))
  }, [me])
  const loadBlocks = useCallback(async () => setBlockedIds((await api.fetchBlocks()).map((b) => b.blocked_id)), [])
  const loadNotifications = useCallback(async () => {
    const limit = notifsLimit.current
    const [list, count] = await Promise.all([api.fetchNotifications(limit), api.countUnreadNotifications()])
    setNotifications(list)
    setHasMoreNotifications(list.length >= limit)
    setUnreadCount(count)
  }, [])
  const loadMoreNotifications = async () => { notifsLimit.current += NOTIFS_PAGE; try { await loadNotifications() } catch (e) { toast(friendly(e), 'error') } }

  // Called for every live change to MY notifications: refresh the bell and announce new ones once.
  const onNotificationEvent = useCallback((payload) => {
    loadNotifications().catch(() => {})
    const n = payload.new
    if (payload.eventType === 'DELETE' || !n || n.read) return
    const key = `${n.id}|${n.created_at}`
    if (seenNotifs.current.has(key)) return
    seenNotifs.current.add(key)
    // If you are looking at that very chat, the message is already on screen: just mark it read.
    if (n.type === 'message_received' && activeChat.current === n.actor_id && document.visibilityState === 'visible') {
      api.markNotificationsReadFrom(n.actor_id, 'message_received').then(() => loadNotifications()).catch(() => {})
      return
    }
    const { title, body } = describeNotification(n)
    toast(body ? `${title}: ${body}` : title, 'info', 5500)
    showBrowserAlert(n)
  }, [loadNotifications, toast])

  const refreshAll = useCallback(async () => {
    await Promise.allSettled([loadRequests(), loadSessions(), loadMessages(), loadNotifications(), loadRatings(), loadBlocks()])
  }, [loadRequests, loadSessions, loadMessages, loadNotifications, loadRatings, loadBlocks])
  loadersRef.current = { requests: loadRequests, sessions: loadSessions, messages: loadMessages, ratings: loadRatings, refreshAll, onNotificationEvent }

  // ---------- first load after login + profile ----------
  useEffect(() => {
    if (!me || !hasProfile) { setReady(false); return }
    let cancelled = false
    ;(async () => {
      try {
        const [profs, groups, mine] = await Promise.all([api.fetchAllProfiles(), api.fetchGroups(), api.fetchMyGroups(me)])
        setUsers(profs.map(api.toProfile), me)
        const mineIds = mine.map((m) => m.group_id)
        setGroups(groups.map((g) => ({ id: g.id, name: g.name, category: g.category,
          members: (g.group_members?.[0]?.count || 0) - (mineIds.includes(g.id) ? 1 : 0) })))   // UI adds +1 when you join
        setJoinedState(mineIds)
        setUsersVersion((v) => v + 1)
        await Promise.all([loadRequests(), loadMessages(), loadSessions(), loadPosts(), loadRatings(), loadProgress(), loadBlocks(), loadNotifications()])
        // Anything unread right now was already there before we opened the app: do not pop toasts for it.
      } catch (e) { console.error(e); toast('Could not load data: ' + friendly(e), 'error') }
      if (!cancelled) setReady(true)
    })()
    return () => { cancelled = true }
  }, [me, hasProfile]) // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- LIVE updates ----------
  useEffect(() => {
    if (!me || !hasProfile) return undefined
    let cancelled = false
    const timers = {}
    // Waits a moment so a burst of changes causes ONE reload.
    const later = (key, fn) => {
      clearTimeout(timers[key])
      timers[key] = setTimeout(() => { if (!cancelled) Promise.resolve(fn()).catch((e) => console.warn('Live refresh failed:', key, e)) }, 250)
    }
    const run = (name) => () => later(name, () => loadersRef.current[name]())
    const onProfile = (payload) => {
      const row = payload.new
      if (!row || row.id === me) return
      upsertUser(api.toProfile(row), me)
      later('users', () => setUsersVersion((v) => v + 1))
    }

    const channel = supabase.channel('live-' + me)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'exchange_requests' }, run('requests'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sessions' }, run('sessions'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, run('messages'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reviews' }, run('ratings'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, onProfile)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${me}` },
        (payload) => loadersRef.current.onNotificationEvent(payload))
      .subscribe((status) => {
        if (cancelled) return
        setLive(status === 'SUBSCRIBED')
        // After a dropped connection comes back, catch up on anything missed.
        if (status === 'SUBSCRIBED' && readyRef.current) later('all', () => loadersRef.current.refreshAll())
      })

    // Coming back to the tab (or the phone waking up) also catches up.
    const onVisible = () => { if (document.visibilityState === 'visible' && readyRef.current) later('all', () => loadersRef.current.refreshAll()) }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', onVisible)

    return () => {
      cancelled = true
      Object.values(timers).forEach(clearTimeout)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', onVisible)
      supabase.removeChannel(channel)
      setLive(false)
    }
  }, [me, hasProfile])

  // ---------- requests ----------
  const hasSent = (id) => requests.some((r) => r.userId === id && r.direction === 'sent' && r.status !== 'rejected')
  const sendRequest = async (u) => {
    if (hasSent(u.id)) return toast('You already sent a request to ' + u.name, 'info')
    // Offer a skill they actually want and ask for one you actually want, when there is one.
    const m = scoreMatch(profile, u)
    try {
      await api.insertRequest({ from_user: me, to_user: u.id,
        offered_skill: m.iTeachThem[0] || profile.teach[0]?.skill || 'a skill',
        requested_skill: m.theyTeachMe[0] || u.teach[0]?.skill || 'a skill' })
      await loadRequests(); toast('Request sent to ' + u.name)
    } catch (e) { toast(friendly(e), 'error') }
  }
  const setRequestStatus = async (id, status) => {
    const r = requests.find((x) => x.id === id)
    try {
      await api.updateRequestStatus(id, status)
      await loadRequests()
      toast(`Request ${status} (${getUser(r.userId).name})`, status === 'accepted' ? 'success' : 'info')
    } catch (e) { toast(friendly(e), 'error') }
  }
  const markViewed = (id) => setViewed([id, ...viewed.filter((v) => v !== id)].slice(0, 5))

  // ---------- messages: chats = people you have messages with + accepted partners ----------
  const conversations = useMemo(() => {
    const map = new Map()
    requests.filter((r) => r.status === 'accepted').forEach((r) => map.set(r.userId, { userId: r.userId, unread: 0, messages: [], lastAt: '' }))
    rawMessages.forEach((m) => {
      const other = m.sender_id === me ? m.receiver_id : m.sender_id
      if (!map.has(other)) map.set(other, { userId: other, unread: 0, messages: [], lastAt: '' })
      const c = map.get(other)
      c.messages.push({ from: m.sender_id === me ? 'me' : 'them', text: m.body, time: fmtTime(m.created_at) })
      c.lastAt = m.created_at
      if (m.receiver_id === me && !m.read) c.unread += 1
    })
    return [...map.values()].filter((c) => !blockedIds.includes(c.userId)).sort((a, b) => b.lastAt.localeCompare(a.lastAt))
  }, [rawMessages, requests, me, blockedIds])

  const sendMessage = async (userId, text) => {
    try { await api.insertMessage({ sender_id: me, receiver_id: userId, body: text }); await loadMessages() }
    catch (e) { toast(friendly(e), 'error') }
  }
  const markRead = (userId) => {
    if (rawMessagesRef.current.some((m) => m.sender_id === userId && m.receiver_id === me && !m.read)) {
      setRawMessages((l) => l.map((m) => (m.sender_id === userId && m.receiver_id === me ? { ...m, read: true } : m)))
      api.markMessagesRead(me, userId).catch(() => {})
    }
    // The bell entry for that person's messages is read too.
    api.markNotificationsReadFrom(userId, 'message_received').then(() => loadNotifications()).catch(() => {})
  }
  const setActiveChat = (userId) => { activeChat.current = userId }

  // ---------- sessions ----------
  // What the form sends to the database. The date and time are the ones the person typed, in THEIR time zone.
  const bookingFields = (form) => {
    const offline = form.type === 'offline'
    return {
      title: form.title.trim(), session_date: form.date, session_time: form.time, time_zone: userTimeZone(),
      duration_minutes: Number(form.duration) || 60, meeting_type: form.type,
      location_name: offline ? form.locationName.trim() : null,
      location_address: offline ? (form.locationAddress || '').trim() || null : null,
    }
  }
  // Every action below waits for the database and returns true/false, so a screen only moves on after it really worked.
  const runSessionAction = async (fn, successMessage, successType = 'success') => {
    try { await fn(); await loadSessions(); if (successMessage) toast(successMessage, successType); return true }
    catch (e) { toast(friendly(e), 'error'); loadSessions().catch(() => {}); return false }
  }
  const proposeSession = (form) => runSessionAction(
    () => api.insertSession({ creator_id: me, partner_id: form.partnerId, proposed_by: me, confirmed: false, status: 'upcoming', ...bookingFields(form) }),
    'Session proposed. We told your partner and will notify you when they answer.')
  const rescheduleSession = (id, form) => runSessionAction(
    () => api.updateSession(id, bookingFields(form)),
    'Changes sent. Waiting for the other person to confirm.')
  const confirmSession = (id) => runSessionAction(() => api.updateSession(id, { confirmed: true }), 'Session confirmed. We told your partner.')
  const cancelSession = (id) => runSessionAction(() => api.updateSession(id, { status: 'cancelled' }), 'Session cancelled. We told your partner.', 'info')
  const completeSession = (id) => runSessionAction(() => api.updateSession(id, { status: 'completed' }), 'Session marked as completed.')
  // Saves a real Google Meet link on the session so both people can see it. Returns true on success.
  const saveMeetLink = (id, url) => runSessionAction(() => api.updateSession(id, { meet_url: url }), 'Google Meet link saved. We told your partner.')

  // ---------- community / learning / groups (these pages hand over the whole new list; we save only the difference) ----------
  const setPosts = (next) => {
    const prev = postsRef.current
    setPostsState(next)
    ;(async () => {
      for (const p of next) {
        const old = prev.find((x) => x.id === p.id)
        if (!old) await api.insertPost({ author_id: me, type: p.type, category: p.category, body: p.text })
        else {
          if (old.liked !== p.liked) await api.setLike(p.id, me, p.liked)
          if (p.comments.length > old.comments.length) await api.insertComment({ post_id: p.id, author_id: me, body: p.comments[p.comments.length - 1].text })
        }
      }
    })().then(loadPosts).catch((e) => { toast(friendly(e), 'error'); loadPosts() })
  }
  const setProgress = (next) => {
    const prev = progressRef.current
    setProgressState(next)
    Object.keys(next).filter((k) => next[k] !== prev[k])
      .forEach((k) => api.upsertProgress(me, k, next[k]).catch((e) => toast(friendly(e), 'error')))
  }
  const setJoinedGroups = (next) => {
    const prev = joinedRef.current
    setJoinedState(next)
    const add = next.filter((x) => !prev.includes(x)); const remove = prev.filter((x) => !next.includes(x))
    Promise.all([...add.map((g) => api.joinGroup(g, me)), ...remove.map((g) => api.leaveGroup(g, me))])
      .catch((e) => { toast(friendly(e), 'error') })
  }

  // ---------- ratings ----------
  const addRating = async ({ sessionId, toUserId, stars, review }) => {
    try {
      await api.insertReview({ session_id: sessionId, reviewer_id: me, reviewee_id: toUserId, stars, review })
      await loadRatings(); toast('Thanks for your rating'); return true
    } catch (e) { toast(friendly(e), 'error'); return false }
  }
  const hasRated = (sessionId) => reviewedSessions.includes(sessionId)
  const getRating = (userId) => ratingStats[userId === 'me' ? me : userId] || { avg: 0, count: 0 }

  // ---------- notifications ----------
  const markNotificationRead = async (n) => {
    if (n.read) return
    setNotifications((l) => l.map((x) => (x.id === n.id ? { ...x, read: true } : x)))
    setUnreadCount((c) => Math.max(0, c - 1))
    try { await api.markNotificationsRead([n.id]) } catch (e) { loadNotifications().catch(() => {}) }
  }
  const markAllNotificationsRead = async () => {
    setNotifications((l) => l.map((x) => ({ ...x, read: true })))
    setUnreadCount(0)
    try { await api.markAllNotificationsRead() } catch (e) { toast(friendly(e), 'error'); loadNotifications().catch(() => {}) }
  }

  // ---------- safety ----------
  const blockPerson = async (id) => {
    try {
      await api.blockUser(id)
      await Promise.all([loadBlocks(), loadRequests(), loadSessions()])
      toast('Blocked. You will no longer see each other.', 'info'); return true
    } catch (e) { toast(friendly(e), 'error'); return false }
  }
  const unblockPerson = async (id) => {
    try { await api.unblockUser(id); await loadBlocks(); toast('Unblocked', 'info'); return true }
    catch (e) { toast(friendly(e), 'error'); return false }
  }
  const reportPerson = async ({ targetId, reason, details, alsoBlock }) => {
    try {
      await api.reportUser({ reporter_id: me, reported_id: targetId, reason, details: (details || '').trim() })
      if (alsoBlock) await blockPerson(targetId)
      toast('Report sent. Thank you for keeping SkillSwap safe.')
      return true
    } catch (e) { toast(friendly(e), 'error'); return false }
  }

  // Numbers shown as little badges in the sidebar.
  const badges = useMemo(() => ({
    requests: requests.filter((r) => r.direction === 'incoming' && r.status === 'pending' && !blockedIds.includes(r.userId)).length,
    messages: conversations.reduce((sum, c) => sum + c.unread, 0),
    sessions: sessions.filter(needsMyAnswer).length,
  }), [requests, conversations, sessions, blockedIds])

  return (
    <AppContext.Provider value={{
      ready, live, usersVersion, requests, sendRequest, hasSent, setRequestStatus,
      conversations, sendMessage, markRead, setActiveChat,
      sessions, proposeSession, rescheduleSession, confirmSession, cancelSession, completeSession, saveMeetLink,
      posts, setPosts, hasMorePosts, loadMorePosts, joinedGroups, setJoinedGroups, viewed, markViewed,
      progress, setProgress, addRating, hasRated, getRating,
      notifications, unreadCount, hasMoreNotifications, loadMoreNotifications, markNotificationRead, markAllNotificationsRead,
      blockedIds, blockPerson, unblockPerson, reportPerson, badges,
      toasts, toast,
    }}>
      {children}
    </AppContext.Provider>
  )
}

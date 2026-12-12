import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Bell, CalendarDays, Inbox, MessageSquare, Star, Info } from 'lucide-react'
import { useApp } from '../context/AppContext.jsx'
import { describeNotification, notificationGroup } from '../lib/notifications.js'

export const groupIcon = { request: Inbox, message: MessageSquare, session: CalendarDays, review: Star, system: Info }

export function timeAgo(iso) {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000))
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  return new Date(iso).toLocaleDateString([], { day: 'numeric', month: 'short' })
}

/** Bell in the top bar: unread count, latest notifications, click to open the related page. */
export default function NotificationBell() {
  const { notifications, unreadCount, markNotificationRead, markAllNotificationsRead, live } = useApp()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const go = (n) => { markNotificationRead(n); setOpen(false); navigate(n.link || '/app/notifications') }

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(!open)} aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`} aria-expanded={open}
        className="relative rounded-full p-2 hover:bg-royal-light">
        <Bell size={22} />
        {unreadCount > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-bold text-white">{unreadCount > 99 ? '99+' : unreadCount}</span>}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            className="absolute right-0 z-30 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-blue-50 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b px-4 py-3">
              <p className="font-bold">Notifications</p>
              {unreadCount > 0 && <button className="text-xs font-semibold text-royal" onClick={markAllNotificationsRead}>Mark all read</button>}
            </div>
            <div className="max-h-96 overflow-y-auto">
              {notifications.length === 0 && <p className="p-6 text-center text-sm text-muted">Nothing yet. Requests, messages and session updates will appear here.</p>}
              {notifications.slice(0, 8).map((n) => {
                const { title, body } = describeNotification(n)
                const Icon = groupIcon[notificationGroup(n.type)] || Info
                return (
                  <button key={n.id} onClick={() => go(n)} className={`flex w-full items-start gap-3 border-b px-4 py-3 text-left last:border-0 hover:bg-canvas ${n.read ? '' : 'bg-royal-light/50'}`}>
                    <Icon size={18} className="mt-0.5 shrink-0 text-royal" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold">{title}</span>
                      {body && <span className="line-clamp-2 block text-xs text-muted">{body}</span>}
                      <span className="mt-0.5 block text-[11px] text-muted">{timeAgo(n.created_at)}</span>
                    </span>
                    {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-royal" aria-label="unread" />}
                  </button>
                )
              })}
            </div>
            <div className="flex items-center justify-between border-t px-4 py-2">
              <button className="text-sm font-semibold text-royal" onClick={() => { setOpen(false); navigate('/app/notifications') }}>View all</button>
              <span className="flex items-center gap-1 text-[11px] text-muted"><span className={`h-2 w-2 rounded-full ${live ? 'bg-emerald-500' : 'bg-slate-300'}`} />{live ? 'Live' : 'Reconnecting...'}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

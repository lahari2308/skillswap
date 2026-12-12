import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BellRing, Info } from 'lucide-react'
import { useApp } from '../context/AppContext.jsx'
import Button from '../components/Button.jsx'
import { groupIcon, timeAgo } from '../components/NotificationBell.jsx'
import { askBrowserAlerts, browserAlertsState, describeNotification, notificationGroup } from '../lib/notifications.js'

/** Full list of notifications with paging, "unread only" filter and desktop alerts switch. */
export default function Notifications() {
  const { notifications, unreadCount, hasMoreNotifications, loadMoreNotifications, markNotificationRead, markAllNotificationsRead, toast, live } = useApp()
  const navigate = useNavigate()
  const [onlyUnread, setOnlyUnread] = useState(false)
  const [alerts, setAlerts] = useState(browserAlertsState())
  const list = onlyUnread ? notifications.filter((n) => !n.read) : notifications

  const enableAlerts = async () => {
    const res = await askBrowserAlerts(); setAlerts(res)
    toast(res === 'granted' ? 'Desktop alerts are on while SkillSwap is open in a background tab.' : 'Desktop alerts were not allowed. You can change this in your browser settings.', res === 'granted' ? 'success' : 'info', 5000)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-extrabold">Notifications</h1>
          <p className="flex items-center gap-1 text-sm text-muted"><span className={`h-2 w-2 rounded-full ${live ? 'bg-emerald-500' : 'bg-slate-300'}`} />{live ? 'Live: new ones appear instantly.' : 'Reconnecting...'}</p></div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setOnlyUnread(!onlyUnread)}>{onlyUnread ? 'Show all' : `Unread only (${unreadCount})`}</Button>
          <Button variant="secondary" disabled={!unreadCount} onClick={markAllNotificationsRead}>Mark all read</Button>
        </div>
      </div>
      {(alerts === 'default') && (
        <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="flex items-center gap-2 text-sm"><BellRing size={18} className="text-royal" />Get a pop-up on your device when SkillSwap is open in another tab.</p>
          <Button onClick={enableAlerts}>Turn on desktop alerts</Button>
        </div>
      )}
      <div className="card divide-y">
        {list.length === 0 && <p className="p-8 text-center text-sm text-muted">{onlyUnread ? 'You are all caught up.' : 'Nothing yet. Requests, messages and session updates will appear here.'}</p>}
        {list.map((n) => {
          const { title, body } = describeNotification(n)
          const Icon = groupIcon[notificationGroup(n.type)] || Info
          return (
            <button key={n.id} onClick={() => { markNotificationRead(n); navigate(n.link || '/app/home') }}
              className={`flex w-full items-start gap-3 px-5 py-4 text-left hover:bg-canvas ${n.read ? '' : 'bg-royal-light/50'}`}>
              <Icon size={20} className="mt-0.5 shrink-0 text-royal" />
              <span className="min-w-0 flex-1"><span className="block text-sm font-bold">{title}</span>
                {body && <span className="block text-sm text-muted">{body}</span>}
                <span className="mt-0.5 block text-xs text-muted">{timeAgo(n.created_at)}</span></span>
              {!n.read && <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-royal" aria-label="unread" />}
            </button>
          )
        })}
      </div>
      {hasMoreNotifications && !onlyUnread && <div className="text-center"><Button variant="secondary" onClick={loadMoreNotifications}>Show older</Button></div>}
    </div>
  )
}

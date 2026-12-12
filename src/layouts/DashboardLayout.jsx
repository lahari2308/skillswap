import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Menu, X, User, Pencil, Bell, Settings, LifeBuoy, LogOut, ShieldCheck } from 'lucide-react'
import Sidebar from '../components/Sidebar.jsx'
import Avatar from '../components/Avatar.jsx'
import ToastContainer from '../components/Toast.jsx'
import NotificationBell from '../components/NotificationBell.jsx'
import ErrorBoundary from '../components/ErrorBoundary.jsx'
import useAuth from '../hooks/useAuth.js'
import { useApp } from '../context/AppContext.jsx'

const menu = [
  ['My Profile', User, 'profile'], ['Edit Profile', Pencil, 'edit'], ['Notification settings', Bell, 'notifications'], ['Privacy and safety', ShieldCheck, 'privacy'],
  ['Account Settings', Settings, 'account'], ['Help and Support', LifeBuoy, 'help'],
]

/** Fixed sidebar (desktop), drawer (mobile), top bar with avatar dropdown, animated page transitions. */
export default function DashboardLayout() {
  const { user, profile, logout } = useAuth()
  const { toast, unreadCount } = useApp()
  const navigate = useNavigate()
  const location = useLocation()
  const [drawer, setDrawer] = useState(false)
  const [dropdown, setDropdown] = useState(false)
  const ref = useRef(null)

  // Close dropdown when clicking elsewhere
  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setDropdown(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  // Unread count in the browser tab title, e.g. "(3) SkillSwap"
  useEffect(() => {
    document.title = unreadCount > 0 ? `(${unreadCount}) SkillSwap` : 'SkillSwap – Learn Together. Grow Together.'
    return () => { document.title = 'SkillSwap – Learn Together. Grow Together.' }
  }, [unreadCount])

  const doLogout = () => { logout(); toast('Logged out'); navigate('/') }

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-blue-50 lg:block"><Sidebar /></aside>

      <AnimatePresence>
        {drawer && (<>
          <motion.div className="fixed inset-0 z-40 bg-ink/40 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} />
          <motion.aside className="fixed inset-y-0 left-0 z-50 w-72 shadow-xl lg:hidden" initial={{ x: -300 }} animate={{ x: 0 }} exit={{ x: -300 }} transition={{ type: 'tween', duration: 0.25 }}>
            <button className="absolute right-3 top-4 z-10 rounded-lg p-1" onClick={() => setDrawer(false)} aria-label="Close menu"><X /></button>
            <Sidebar onNavigate={() => setDrawer(false)} />
          </motion.aside>
        </>)}
      </AnimatePresence>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-blue-50 bg-white/90 px-4 py-3 backdrop-blur">
          <button className="rounded-lg p-2 hover:bg-royal-light lg:hidden" onClick={() => setDrawer(true)} aria-label="Open menu"><Menu /></button>
          <p className="hidden text-sm text-muted lg:block">Learn Together. Grow Together.</p>
          <div className="flex items-center gap-1">
          <NotificationBell />
          <div className="relative" ref={ref}>
            <button onClick={() => setDropdown(!dropdown)} aria-label="Profile menu" aria-expanded={dropdown} className="rounded-full ring-2 ring-royal/30">
              <Avatar name={profile?.name || user?.name || 'User'} src={profile?.photo} size="h-10 w-10" />
            </button>
            <AnimatePresence>
              {dropdown && (
                <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                  className="absolute right-0 mt-2 w-56 rounded-2xl border border-blue-50 bg-white p-2 shadow-xl">
                  <p className="truncate px-3 py-2 text-sm font-bold">{profile?.name}</p>
                  {menu.map(([label, Icon, tab]) => (
                    <button key={tab} onClick={() => { setDropdown(false); navigate('/app/settings?tab=' + tab) }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-royal-light"><Icon size={16} />{label}</button>
                  ))}
                  <button onClick={doLogout} className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50"><LogOut size={16} />Logout</button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl p-4 md:p-6">
          <AnimatePresence mode="wait">
            <motion.div key={location.pathname} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
              <ErrorBoundary key={location.pathname}><Outlet /></ErrorBoundary>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      <ToastContainer />
    </div>
  )
}

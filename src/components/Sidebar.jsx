import { NavLink } from 'react-router-dom'
import { motion } from 'framer-motion'
import Logo from './Logo.jsx'
import { useApp } from '../context/AppContext.jsx'
import { Home, Compass, Sparkles, Users, Inbox, MessageSquare, CalendarDays, GraduationCap } from 'lucide-react'

// Exact labels + descriptions from the brief
export const NAV_ITEMS = [
  { to: '/app/home', label: 'Home', desc: 'Personalized dashboard', icon: Home },
  { to: '/app/explore', label: 'Explore', desc: 'Discover people and skills', icon: Compass },
  { to: '/app/matches', label: 'Matches', desc: 'Smart skill recommendations', icon: Sparkles },
  { to: '/app/community', label: 'Community', desc: 'Posts, discussions and projects', icon: Users },
  { to: '/app/requests', label: 'Requests', desc: 'Manage exchanges', icon: Inbox },
  { to: '/app/messages', label: 'Messages', desc: 'Chat with other users', icon: MessageSquare },
  { to: '/app/sessions', label: 'Sessions', desc: 'Schedule and track learning', icon: CalendarDays },
  { to: '/app/my-learning', label: 'My Learning', desc: 'Track personal progress', icon: GraduationCap },
]

/** Sidebar list. onNavigate closes the mobile drawer after a click. */
export default function Sidebar({ onNavigate }) {
  const { badges } = useApp()
  const badgeFor = { '/app/requests': badges.requests, '/app/messages': badges.messages, '/app/sessions': badges.sessions }
  return (
    <div className="flex h-full flex-col bg-white">
      <div className="px-5 py-5"><Logo /></div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3">
        {NAV_ITEMS.map(({ to, label, desc, icon: Icon }) => (
          <NavLink key={to} to={to} onClick={onNavigate} className="relative block rounded-xl">
            {({ isActive }) => (
              <motion.div whileHover={{ x: 3 }} className={`relative flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors ${isActive ? 'text-royal' : 'text-muted hover:bg-canvas'}`}>
                {isActive && <motion.span layoutId="activeTab" className="absolute inset-0 rounded-xl bg-royal-light" />}
                {isActive && <motion.span layoutId="activeBar" className="absolute left-0 top-2 h-[calc(100%-1rem)] w-1 rounded-full bg-royal" />}
                <Icon size={20} className="relative" />
                <span className="relative"><span className="block text-sm font-bold">{label}</span><span className="block text-[11px] leading-tight opacity-80">{desc}</span></span>
                {badgeFor[to] > 0 && <span className="relative ml-auto rounded-full bg-royal px-2 py-0.5 text-xs font-bold text-white" aria-label={`${badgeFor[to]} need attention`}>{badgeFor[to]}</span>}
              </motion.div>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

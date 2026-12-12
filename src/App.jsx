import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import useAuth from './hooks/useAuth.js'
import { useApp } from './context/AppContext.jsx'
import DashboardLayout from './layouts/DashboardLayout.jsx'
import LandingPage from './pages/LandingPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import ProfileSetup from './pages/ProfileSetup.jsx'
import Home from './pages/Home.jsx'
import Explore from './pages/Explore.jsx'
import Matches from './pages/Matches.jsx'
import Community from './pages/Community.jsx'
import Requests from './pages/Requests.jsx'
import Messages from './pages/Messages.jsx'
import Sessions from './pages/Sessions.jsx'
import MyLearning from './pages/MyLearning.jsx'
import Settings from './pages/Settings.jsx'
import Notifications from './pages/Notifications.jsx'
import ResetPassword from './pages/ResetPassword.jsx'
import { Terms, Privacy, ContactPage } from './pages/Legal.jsx'

const Splash = ({ text = 'Loading SkillSwap...' }) => (
  <div className="flex min-h-screen items-center justify-center text-sm font-semibold text-royal">{text}</div>
)

/** Journey: Landing -> Login -> Profile Setup -> Dashboard */
function Guard({ children, needProfile = true }) {
  const { user, profile, loading } = useAuth()
  const { ready } = useApp()
  if (loading) return <Splash />
  if (!user) return <Navigate to="/login" replace />
  if (needProfile && !profile) return <Navigate to="/profile-setup" replace />
  if (needProfile && !ready) return <Splash />
  return children
}

export default function App() {
  const { user, profile, loading, recovery, isSupabaseConfigured } = useAuth()
  const { pathname } = useLocation()

  if (!isSupabaseConfigured) {
    return (
      <div className="mx-auto max-w-lg p-8">
        <h1 className="text-xl font-extrabold">Supabase is not connected yet</h1>
        <p className="mt-2 text-sm text-muted">Create a file named <b>.env</b> in the project root with VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (see .env.example), then stop and restart <b>npm run dev</b>.</p>
      </div>
    )
  }

  // Arrived from a "reset password" email: send the person to the new-password page first
  if (recovery && pathname !== '/reset-password') return <Navigate to="/reset-password" replace />

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/terms" element={<Terms />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/login" element={loading ? <Splash /> : user ? <Navigate to={profile ? '/app/home' : '/profile-setup'} replace /> : <LoginPage />} />
      <Route path="/profile-setup" element={<Guard needProfile={false}>{profile ? <Navigate to="/app/home" replace /> : <ProfileSetup />}</Guard>} />
      <Route path="/app" element={<Guard><DashboardLayout /></Guard>}>
        <Route index element={<Navigate to="home" replace />} />
        <Route path="home" element={<Home />} />
        <Route path="explore" element={<Explore />} />
        <Route path="matches" element={<Matches />} />
        <Route path="community" element={<Community />} />
        <Route path="requests" element={<Requests />} />
        <Route path="messages" element={<Messages />} />
        <Route path="sessions" element={<Sessions />} />
        <Route path="my-learning" element={<MyLearning />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

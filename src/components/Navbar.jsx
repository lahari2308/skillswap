import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import Logo from './Logo.jsx'
import Button from './Button.jsx'

const links = [['How it works', 'how'], ['Skills', 'skills'], ['Benefits', 'benefits'], ['Stories', 'stories']]

/** Landing page navigation bar. Links smooth-scroll to sections. */
export default function Navbar() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const go = (id) => { document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }); setOpen(false) }
  return (
    <header className="sticky top-0 z-40 border-b border-blue-50 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to="/" aria-label="SkillSwap home"><Logo /></Link>
        <nav className="hidden items-center gap-6 md:flex">
          {links.map(([label, id]) => <button key={id} onClick={() => go(id)} className="text-sm font-semibold text-muted hover:text-royal">{label}</button>)}
        </nav>
        <div className="hidden gap-2 md:flex">
          <Button variant="ghost" onClick={() => navigate('/login')}>Log in</Button>
          <Button onClick={() => navigate('/login')}>Get Started</Button>
        </div>
        <button className="md:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu">{open ? <X /> : <Menu />}</button>
      </div>
      {open && (
        <div className="space-y-1 border-t bg-white px-4 py-3 md:hidden">
          {links.map(([label, id]) => <button key={id} onClick={() => go(id)} className="block w-full rounded-lg px-3 py-2 text-left font-semibold hover:bg-royal-light">{label}</button>)}
          <Button className="mt-2 w-full" onClick={() => navigate('/login')}>Get Started</Button>
        </div>
      )}
    </header>
  )
}

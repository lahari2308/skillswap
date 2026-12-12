import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Github, Instagram, Linkedin, Twitter } from 'lucide-react'
import Modal from './Modal.jsx'

const about = 'SkillSwap helps students teach what they know and learn what they need from each other, for free.'

export default function Footer() {
  const [aboutOpen, setAboutOpen] = useState(false)
  return (
    <footer className="bg-royal-dark text-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 md:flex-row">
        <p className="font-bold">SkillSwap <span className="font-normal opacity-70">© {new Date().getFullYear()}</span></p>
        <nav className="flex gap-5 text-sm" aria-label="Footer">
          <button onClick={() => setAboutOpen(true)} className="opacity-90 hover:underline">About</button>
          <Link to="/contact" className="opacity-90 hover:underline">Contact</Link>
          <Link to="/terms" className="opacity-90 hover:underline">Terms</Link>
          <Link to="/privacy" className="opacity-90 hover:underline">Privacy Policy</Link>
        </nav>
        <div className="flex gap-3">
          {[[Twitter, 'https://twitter.com', 'Twitter'], [Instagram, 'https://instagram.com', 'Instagram'], [Linkedin, 'https://linkedin.com', 'LinkedIn'], [Github, 'https://github.com', 'GitHub']].map(([Icon, href, label]) => (
            <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={label} className="rounded-full bg-white/10 p-2 hover:bg-white/20"><Icon size={16} /></a>
          ))}
        </div>
      </div>
      <Modal open={aboutOpen} onClose={() => setAboutOpen(false)} title="About"><p className="text-sm text-muted">{about}</p></Modal>
    </footer>
  )
}

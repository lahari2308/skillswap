import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { UserPlus, Search, Handshake, Code2, Palette, Mic, Camera, BookOpen, Briefcase, Gift, ShieldCheck, Zap, Star } from 'lucide-react'
import Navbar from '../components/Navbar.jsx'
import Footer from '../components/Footer.jsx'
import Button from '../components/Button.jsx'
import SkillCard from '../components/SkillCard.jsx'
import Avatar from '../components/Avatar.jsx'
import { Watermark } from '../components/Logo.jsx'

const steps = [[UserPlus, 'Create your profile', 'Tell us what you can teach and what you want to learn.'],
  [Search, 'Find your skill partner', 'We match you with students whose skills complement yours.'],
  [Handshake, 'Exchange knowledge', 'Schedule sessions, chat and grow together.']]
const skills = [[Code2, 'Programming', 120], [Palette, 'Design', 86], [Mic, 'Communication', 64], [Camera, 'Photography', 41], [BookOpen, 'Academics', 98], [Briefcase, 'Business', 52]]
const benefits = [[Gift, 'Completely free', 'Swap skills instead of paying for courses.'], [ShieldCheck, 'Student community', 'Learn with peers from colleges across India.'], [Zap, 'Learn faster', 'Teaching others is the best way to master a skill.']]
const stories = [['Diya S.', 'NIFT Delhi', 'I taught UI/UX and learned Java in return. Best study partner ever.'],
  ['Karthik R.', 'IISc Bengaluru', 'Found a React mentor within a day of joining.'],
  ['Meera N.', 'Christ University', 'My pitch skills improved because I had to explain them to others.']]

export default function LandingPage() {
  const navigate = useNavigate()
  return (
    <div>
      <Navbar />
      {/* HERO */}
      <section className="relative isolate mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-2 md:py-24">
        <Watermark className="absolute -left-10 top-6 hidden h-96 w-96 opacity-[0.06] md:block" />
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <h1 className="text-4xl font-extrabold leading-tight md:text-6xl">Learn Together. Grow Together.</h1>
          <p className="mt-5 max-w-lg text-lg text-muted">SkillSwap connects students who want to trade skills. Teach what you know, learn what you need, and build a network along the way.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button className="px-6 py-3" onClick={() => navigate('/login')}>Get Started</Button>
            <Button variant="secondary" className="px-6 py-3" onClick={() => document.getElementById('skills')?.scrollIntoView({ behavior: 'smooth' })}>Explore Skills</Button>
          </div>
        </motion.div>

        {/* Illustration: two students swapping skills, floating gently */}
        <div className="relative mx-auto h-80 w-full max-w-md">
          <motion.div animate={{ y: [0, -12, 0] }} transition={{ repeat: Infinity, duration: 5 }} className="card absolute left-0 top-4 w-56 p-4">
            <div className="flex items-center gap-2"><Avatar name="Aarav Mehta" /><div><p className="text-sm font-bold">Aarav</p><p className="text-xs text-muted">Teaches Java</p></div></div>
            <p className="mt-3 text-xs text-muted">Wants to learn</p><span className="chip">UI/UX</span>
          </motion.div>
          <motion.div animate={{ y: [0, 14, 0] }} transition={{ repeat: Infinity, duration: 6 }} className="card absolute bottom-4 right-0 w-56 p-4">
            <div className="flex items-center gap-2"><Avatar name="Diya Sharma" /><div><p className="text-sm font-bold">Diya</p><p className="text-xs text-muted">Teaches UI/UX</p></div></div>
            <p className="mt-3 text-xs text-muted">Wants to learn</p><span className="chip">Java</span>
          </motion.div>
          <motion.div animate={{ rotate: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 4 }} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-royal p-4 text-white shadow-soft"><Handshake size={28} /></motion.div>
          <div className="absolute right-6 top-0 rounded-full bg-royal-light px-3 py-1 text-xs font-bold text-royal">96% match</div>
        </div>
      </section>

      <section id="how" className="bg-white py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-center text-3xl font-extrabold">How SkillSwap Works</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {steps.map(([Icon, title, text], i) => (
              <motion.div key={title} whileHover={{ y: -6 }} className="card p-6 text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-royal-light text-royal"><Icon size={26} /></span>
                <h3 className="mt-4 font-bold">{i + 1}. {title}</h3><p className="mt-2 text-sm text-muted">{text}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section id="skills" className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center text-3xl font-extrabold">Popular skills</h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {skills.map(([icon, name, count]) => <SkillCard key={name} icon={icon} name={name} count={count} onClick={() => navigate('/login')} />)}
        </div>
      </section>

      <section id="benefits" className="bg-white py-16">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 md:grid-cols-3">
          {benefits.map(([Icon, title, text]) => (
            <div key={title} className="flex gap-4"><span className="h-fit rounded-xl bg-royal p-3 text-white"><Icon size={22} /></span><div><h3 className="font-bold">{title}</h3><p className="text-sm text-muted">{text}</p></div></div>
          ))}
        </div>
      </section>

      <section id="stories" className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center text-3xl font-extrabold">What students say</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {stories.map(([name, college, quote]) => (
            <motion.div key={name} whileHover={{ y: -4 }} className="card p-6">
              <div className="flex gap-0.5 text-royal">{[...Array(5)].map((_, i) => <Star key={i} size={14} fill="currentColor" />)}</div>
              <p className="mt-3 text-sm">“{quote}”</p>
              <div className="mt-4 flex items-center gap-2"><Avatar name={name} size="h-9 w-9" /><div><p className="text-sm font-bold">{name}</p><p className="text-xs text-muted">{college}</p></div></div>
            </motion.div>
          ))}
        </div>
      </section>
      <Footer />
    </div>
  )
}

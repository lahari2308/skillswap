import { Award, BookOpen, CheckCircle2, GraduationCap, Plus, Trophy } from 'lucide-react'
import { motion } from 'framer-motion'
import useAuth from '../hooks/useAuth.js'
import { useApp } from '../context/AppContext.jsx'
import { getUser } from '../data/demoUsers.js'
import Button from '../components/Button.jsx'

export default function MyLearning() {
  const { profile } = useAuth()
  const { sessions, progress, setProgress, toast } = useApp()
  const learning = profile.learn.map((l) => (typeof l === 'string' ? l : l.skill))
  const pct = (s) => progress[s] ?? 0
  const mastered = learning.filter((s) => pct(s) >= 100)
  const inProgress = learning.filter((s) => pct(s) < 100)
  const completed = sessions.filter((s) => s.status === 'completed')

  const log = (skill) => {
    const next = Math.min(100, pct(skill) + 10)
    setProgress({ ...progress, [skill]: next })
    toast(next === 100 ? `You mastered ${skill}!` : `${skill} progress: ${next}%`)
  }

  // Badges are earned automatically from your activity
  const badges = [
    [Award, 'First Session', completed.length >= 1],
    [BookOpen, 'Curious Learner', learning.length >= 2],
    [GraduationCap, 'Skill Teacher', profile.teach.length >= 1],
    [Trophy, 'Skill Master', mastered.length >= 1],
  ]

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-extrabold">My Learning</h1><p className="text-sm text-muted">Track personal progress</p></div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[['Learning', inProgress.length], ['Sessions completed', completed.length], ['Skills mastered', mastered.length]].map(([l, n]) => (
          <div key={l} className="card p-5"><p className="text-3xl font-extrabold text-royal">{n}</p><p className="text-sm text-muted">{l}</p></div>
        ))}
      </div>

      <section className="card p-5">
        <h2 className="mb-3 font-bold">Skills I'm learning</h2>
        {inProgress.length === 0 && <p className="text-sm text-muted">All your skills are mastered. Add new ones in Edit Profile.</p>}
        <div className="space-y-4">
          {inProgress.map((s) => (
            <div key={s}>
              <div className="mb-1 flex items-center justify-between text-sm"><span className="font-semibold">{s}</span>
                <span className="flex items-center gap-2">{pct(s)}%<Button variant="secondary" className="!px-2 !py-1 text-xs" onClick={() => log(s)}><Plus size={12} />Log progress</Button></span></div>
              <div className="h-2 overflow-hidden rounded-full bg-royal-light"><motion.div className="h-full bg-royal" animate={{ width: pct(s) + '%' }} /></div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="card p-5"><h2 className="mb-3 font-bold">Skills I'm teaching</h2>
          <div className="flex flex-wrap gap-2">{profile.teach.map((t) => <span key={t.skill} className="chip">{t.skill} · {t.level}</span>)}</div></section>
        <section className="card p-5"><h2 className="mb-3 font-bold">Skills mastered</h2>
          {mastered.length === 0 ? <p className="text-sm text-muted">Reach 100% on a skill to master it.</p> : <div className="flex flex-wrap gap-2">{mastered.map((s) => <span key={s} className="chip gap-1"><CheckCircle2 size={12} />{s}</span>)}</div>}</section>
      </div>

      <section className="card p-5"><h2 className="mb-3 font-bold">Achievements and badges</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {badges.map(([Icon, name, earned]) => (
            <div key={name} className={`rounded-2xl border p-4 text-center ${earned ? 'border-royal/30 bg-royal-light text-royal' : 'border-slate-200 text-slate-400'}`}>
              <Icon className="mx-auto" /><p className="mt-2 text-sm font-bold">{name}</p><p className="text-xs">{earned ? 'Earned' : 'Locked'}</p></div>
          ))}
        </div>
      </section>

      <section className="card p-5"><h2 className="mb-3 font-bold">Learning history</h2>
        {completed.length === 0 ? <p className="text-sm text-muted">Completed sessions will appear here.</p> : completed.map((s) => (
          <div key={s.id} className="flex justify-between border-b py-2 text-sm last:border-0"><span><b>{s.title}</b> with {getUser(s.partnerId)?.name}</span><span className="text-muted">{s.date}</span></div>
        ))}</section>
    </div>
  )
}

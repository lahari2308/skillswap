import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Camera } from 'lucide-react'
import Button from '../components/Button.jsx'
import Avatar from '../components/Avatar.jsx'
import SkillPicker from '../components/SkillPicker.jsx'
import useAuth from '../hooks/useAuth.js'

const STEPS = ['Personal info', 'Skills I can teach', 'Skills I want to learn', 'Learning preferences']
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const SLOTS = ['Morning (6-12)', 'Afternoon (12-5)', 'Evening (5-9)', 'Night (9-12)']
const DURATIONS = ['30 minutes', '1 hour', '1.5 hours', '2 hours']
const YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Postgraduate']

// Defined outside the page component so inputs keep focus while typing.
const Chip = ({ active, children, onClick }) => (
  <button type="button" onClick={onClick} className={`rounded-full border px-3 py-1.5 text-sm font-medium ${active ? 'border-royal bg-royal text-white' : 'border-slate-200 hover:border-royal'}`}>{children}</button>
)
const Field = ({ label, id, error, children }) => (
  <div><label className="label" htmlFor={id}>{label}</label>{children}{error && <p className="error-text">{error}</p>}</div>
)

/** Multi-step profile builder. Also reused by Settings > Edit Profile via `initial` + `onDone`. */
export default function ProfileSetup({ initial, onDone }) {
  const { user, saveProfile } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [data, setData] = useState(initial || {
    photo: '', name: user?.name || '', college: '', dept: '', year: '', bio: '',
    teach: [], learn: [], learnLevel: 'Beginner', mode: 'Online', days: [], slots: [], duration: '1 hour',
  })
  const set = (patch) => setData((d) => ({ ...d, ...patch }))
  const toggle = (key, v) => set({ [key]: data[key].includes(v) ? data[key].filter((x) => x !== v) : [...data[key], v] })

  const onPhoto = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/') || file.size > 1024 * 1024) return setErrors({ photo: 'Choose an image under 1 MB.' })
    const reader = new FileReader()
    reader.onload = () => { set({ photo: reader.result }); setErrors({}) }   // Later: upload to Supabase Storage
    reader.readAsDataURL(file)
  }

  const validate = () => {
    const e = {}
    if (step === 0) {
      if (data.name.trim().length < 2) e.name = 'Enter your full name.'
      if (!data.college.trim()) e.college = 'Enter your college name.'
      if (!data.dept.trim()) e.dept = 'Enter your department or branch.'
      if (!data.year) e.year = 'Select your year of study.'
      if (data.bio.trim().length < 10) e.bio = 'Write a short bio (at least 10 characters).'
    }
    if (step === 1 && data.teach.length === 0) e.teach = 'Add at least one skill you can teach.'
    if (step === 2 && data.learn.length === 0) e.learn = 'Add at least one skill you want to learn.'
    if (step === 3) {
      if (data.days.length === 0) e.days = 'Pick at least one day.'
      if (data.slots.length === 0) e.slots = 'Pick at least one time slot.'
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const next = () => validate() && setStep(step + 1)
  const finish = async () => {
    if (!validate()) return
    setSaving(true)
    const ok = await saveProfile(data)   // uploads the photo and saves to the database
    setSaving(false)
    if (!ok) return                      // stay on the form if saving failed
    onDone ? onDone() : navigate('/app/home')
  }

  return (
    <div className={onDone ? '' : 'flex min-h-screen items-center justify-center bg-canvas p-4'}>
      <div className="card w-full max-w-2xl p-6 sm:p-8">
        <h1 className="text-2xl font-extrabold">{onDone ? 'Edit your profile' : 'Set up your profile'}</h1>
        <p className="text-sm text-muted">Step {step + 1} of {STEPS.length}: {STEPS[step]}</p>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-royal-light" role="progressbar" aria-valuenow={step + 1} aria-valuemax={STEPS.length}>
          <motion.div className="h-full rounded-full bg-royal" animate={{ width: ((step + 1) / STEPS.length) * 100 + '%' }} />
        </div>

        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.2 }} className="mt-6 space-y-4">
            {step === 0 && (<>
              <div className="flex items-center gap-4">
                <Avatar name={data.name || 'You'} src={data.photo} size="h-20 w-20" text="text-xl" />
                <div>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-royal/30 px-4 py-2 text-sm font-semibold text-royal hover:bg-royal-light">
                    <Camera size={16} />Upload photo<input type="file" accept="image/*" className="hidden" onChange={onPhoto} />
                  </label>
                  {errors.photo && <p className="error-text">{errors.photo}</p>}
                </div>
              </div>
              <Field label="Full name" id="name" error={errors.name}><input id="name" className="input" value={data.name} onChange={(e) => set({ name: e.target.value })} /></Field>
              <Field label="College name" id="college" error={errors.college}><input id="college" className="input" value={data.college} onChange={(e) => set({ college: e.target.value })} /></Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Department / Branch" id="dept" error={errors.dept}><input id="dept" className="input" value={data.dept} onChange={(e) => set({ dept: e.target.value })} /></Field>
                <Field label="Year of study" id="year" error={errors.year}>
                  <select id="year" className="input" value={data.year} onChange={(e) => set({ year: e.target.value })}><option value="">Select</option>{YEARS.map((y) => <option key={y}>{y}</option>)}</select>
                </Field>
              </div>
              <Field label="Short bio" id="bio" error={errors.bio}><textarea id="bio" rows={3} maxLength={160} className="input" value={data.bio} onChange={(e) => set({ bio: e.target.value })} /></Field>
            </>)}

            {step === 1 && (<><SkillPicker value={data.teach} onChange={(teach) => set({ teach })} levelLabel="Your proficiency" />{errors.teach && <p className="error-text">{errors.teach}</p>}</>)}

            {step === 2 && (<>
              <SkillPicker withLevel={false} levelLabel="Preferred learning level" value={data.learn.map((l) => (typeof l === 'string' ? { skill: l } : l))}
                onChange={(learn) => set({ learn })} />
              <Field label="Preferred learning level" id="ll"><select id="ll" className="input" value={data.learnLevel} onChange={(e) => set({ learnLevel: e.target.value })}>{['Beginner', 'Intermediate', 'Advanced'].map((l) => <option key={l}>{l}</option>)}</select></Field>
              {errors.learn && <p className="error-text">{errors.learn}</p>}
            </>)}

            {step === 3 && (<>
              <div><p className="label">Learning mode</p><div className="flex gap-2">{['Online', 'Offline', 'Both'].map((m) => <Chip key={m} active={data.mode === m} onClick={() => set({ mode: m })}>{m}</Chip>)}</div></div>
              <div><p className="label">Available days</p><div className="flex flex-wrap gap-2">{DAYS.map((d) => <Chip key={d} active={data.days.includes(d)} onClick={() => toggle('days', d)}>{d}</Chip>)}</div>{errors.days && <p className="error-text">{errors.days}</p>}</div>
              <div><p className="label">Preferred time slots</p><div className="flex flex-wrap gap-2">{SLOTS.map((s) => <Chip key={s} active={data.slots.includes(s)} onClick={() => toggle('slots', s)}>{s}</Chip>)}</div>{errors.slots && <p className="error-text">{errors.slots}</p>}</div>
              <Field label="Preferred session length" id="dur"><select id="dur" className="input" value={data.duration} onChange={(e) => set({ duration: e.target.value })}>{DURATIONS.map((d) => <option key={d}>{d}</option>)}</select></Field>
            </>)}
          </motion.div>
        </AnimatePresence>

        <div className="mt-8 flex justify-between">
          <Button variant="secondary" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</Button>
          {step < STEPS.length - 1 ? <Button onClick={next}>Next</Button> : <Button onClick={finish} disabled={saving}>{saving ? 'Saving...' : onDone ? 'Save changes' : 'Complete Profile'}</Button>}
        </div>
      </div>
    </div>
  )
}

import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { ALL_SKILLS, CATEGORIES, LEVELS } from '../data/demoSkills.js'

/**
 * Searchable skill selector used in Profile Setup.
 * value: [{ skill, level }]. withLevel=false -> only skill names are collected.
 */
export default function SkillPicker({ value, onChange, withLevel = true, levelLabel = 'Level' }) {
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All')
  const [level, setLevel] = useState('Beginner')

  const options = ALL_SKILLS.filter((s) =>
    (cat === 'All' || s.category === cat) && s.name.toLowerCase().includes(q.toLowerCase()) && !value.some((v) => v.skill === s.name))

  const add = (name) => onChange([...value, { skill: name, level }])
  const remove = (name) => onChange(value.filter((v) => v.skill !== name))

  return (
    <div className="space-y-3">
      <input className="input" placeholder="Search skills..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search skills" />
      <div className="flex flex-wrap gap-2">
        {['All', ...CATEGORIES].map((c) => (
          <button type="button" key={c} onClick={() => setCat(c)}
            className={`rounded-full px-3 py-1 text-xs font-semibold ${cat === c ? 'bg-royal text-white' : 'bg-royal-light text-royal'}`}>{c}</button>
        ))}
      </div>
      <div className="flex items-center gap-2 text-sm">
        <span className="font-semibold">{levelLabel}:</span>
        <select className="input !w-auto" value={level} onChange={(e) => setLevel(e.target.value)}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select>
      </div>
      <div className="flex max-h-32 flex-wrap gap-2 overflow-y-auto">
        {options.map((s) => (
          <button type="button" key={s.name} onClick={() => add(s.name)} className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1 text-xs font-medium hover:border-royal hover:text-royal">
            <Plus size={12} />{s.name}
          </button>
        ))}
        {options.length === 0 && <p className="text-xs text-muted">No more skills match your search.</p>}
      </div>
      <div className="flex flex-wrap gap-2 border-t pt-3">
        {value.length === 0 && <p className="text-xs text-muted">Nothing added yet.</p>}
        {value.map((v) => (
          <span key={v.skill} className="chip gap-1">{v.skill}{withLevel && ` · ${v.level}`}
            <button type="button" onClick={() => remove(v.skill)} aria-label={'Remove ' + v.skill}><X size={12} /></button></span>
        ))}
      </div>
    </div>
  )
}

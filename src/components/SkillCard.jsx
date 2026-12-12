import { motion } from 'framer-motion'

/** Small clickable skill tile used on the landing page. */
export default function SkillCard({ icon: Icon, name, count, onClick }) {
  return (
    <motion.button whileHover={{ y: -4 }} onClick={onClick} className="card flex items-center gap-3 p-4 text-left">
      <span className="rounded-xl bg-royal-light p-3 text-royal"><Icon size={22} /></span>
      <span><span className="block font-bold">{name}</span><span className="text-xs text-muted">{count} students teaching</span></span>
    </motion.button>
  )
}

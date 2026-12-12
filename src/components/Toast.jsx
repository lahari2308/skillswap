import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, Info, XCircle } from 'lucide-react'
import { useApp } from '../context/AppContext.jsx'

const icons = { success: CheckCircle2, info: Info, error: XCircle }

/** Renders toast notifications bottom-right. Trigger with `toast('message')` from useApp(). */
export default function ToastContainer() {
  const { toasts } = useApp()
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex flex-col gap-2" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => {
          const Icon = icons[t.type] || Info
          return (
            <motion.div key={t.id} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }}
              className="flex items-center gap-2 rounded-xl border border-blue-100 bg-white px-4 py-3 text-sm font-medium shadow-soft">
              <Icon size={18} className={t.type === 'error' ? 'text-red-500' : 'text-royal'} /> {t.message}
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}

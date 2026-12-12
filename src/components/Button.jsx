import { motion } from 'framer-motion'

const styles = {
  primary: 'bg-royal text-white hover:bg-royal-dark shadow-soft',
  secondary: 'bg-white text-royal border border-royal/30 hover:bg-royal-light',
  ghost: 'text-royal hover:bg-royal-light',
  danger: 'bg-white text-red-600 border border-red-200 hover:bg-red-50',
}

/** Reusable button with hover + click animation. variant: primary | secondary | ghost | danger */
export default function Button({ variant = 'primary', className = '', children, ...props }) {
  return (
    <motion.button
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.96 }}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  )
}

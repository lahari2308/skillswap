const colors = ['bg-royal', 'bg-sky-500', 'bg-indigo-500', 'bg-blue-700', 'bg-cyan-600']

/** Round avatar: shows an uploaded photo if available, otherwise coloured initials. */
export default function Avatar({ name = '?', src, size = 'h-11 w-11', text = 'text-sm' }) {
  const initials = name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()
  if (src) return <img src={src} alt={name} className={`${size} shrink-0 rounded-full object-cover`} />
  const color = colors[name.length % colors.length]
  return <div className={`${size} ${text} ${color} flex shrink-0 items-center justify-center rounded-full font-bold text-white`}>{initials}</div>
}

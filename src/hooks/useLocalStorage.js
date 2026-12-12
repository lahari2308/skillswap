import { useEffect, useState } from 'react'

// Like useState, but the value is saved in localStorage (demo persistence).
export default function useLocalStorage(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key)
      return saved ? JSON.parse(saved) : initial
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* storage full */ }
  }, [key, value])
  return [value, setValue]
}

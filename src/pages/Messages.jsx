import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Search, Send } from 'lucide-react'
import { useApp } from '../context/AppContext.jsx'
import { getUser } from '../data/demoUsers.js'
import Avatar from '../components/Avatar.jsx'
import Button from '../components/Button.jsx'
import ReportButton from '../components/ReportModal.jsx'

export default function Messages() {
  const { conversations, sendMessage, markRead, setActiveChat } = useApp()
  const [activeId, setActiveId] = useState(null)
  const [q, setQ] = useState('')
  const [text, setText] = useState('')
  const endRef = useRef(null)
  const active = conversations.find((c) => c.userId === activeId)

  // Tell the app which chat is open, so a new message there is not announced as a pop-up
  useEffect(() => { setActiveChat(activeId); return () => setActiveChat(null) }, [activeId]) // eslint-disable-line
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [active?.messages.length])
  useEffect(() => { if (activeId) markRead(activeId) }, [activeId, active?.messages.length]) // eslint-disable-line

  const list = conversations.filter((c) => getUser(c.userId).name.toLowerCase().includes(q.toLowerCase()))
  const send = () => { if (!text.trim()) return; sendMessage(activeId, text.trim()); setText('') }

  return (
    <div className="card flex h-[calc(100vh-9rem)] min-h-[420px] overflow-hidden">
      <div className={`w-full flex-col border-r md:flex md:w-80 ${activeId ? 'hidden' : 'flex'}`}>
        <div className="p-4"><h1 className="mb-3 text-xl font-extrabold">Messages</h1>
          <div className="relative"><Search size={16} className="absolute left-3 top-3 text-muted" /><input className="input pl-9" placeholder="Search conversations" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search conversations" /></div></div>
        <div className="flex-1 overflow-y-auto">
          {list.map((c) => {
            const u = getUser(c.userId); const last = c.messages[c.messages.length - 1]
            return (
              <button key={c.userId} onClick={() => setActiveId(c.userId)} className={`flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-canvas ${activeId === c.userId ? 'bg-royal-light' : ''}`}>
                <Avatar name={u.name} /><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{u.name}</p><p className="truncate text-xs text-muted">{last?.text}</p></div>
                {c.unread > 0 && <span className="rounded-full bg-royal px-2 py-0.5 text-xs font-bold text-white">{c.unread}</span>}
              </button>
            )
          })}
          {list.length === 0 && <p className="p-4 text-sm text-muted">No conversations found.</p>}
        </div>
      </div>
      <div className={`min-w-0 flex-1 flex-col md:flex ${activeId ? 'flex' : 'hidden'}`}>
        {!active ? <div className="m-auto text-sm text-muted">Select a conversation to start chatting.</div> : (<>
          <div className="flex items-center gap-3 border-b p-4">
            <button className="md:hidden" onClick={() => setActiveId(null)} aria-label="Back to conversations"><ArrowLeft /></button>
            <Avatar name={getUser(active.userId).name} /><p className="font-bold">{getUser(active.userId).name}</p>
            <ReportButton user={getUser(active.userId)} className="ml-auto" />
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto bg-canvas p-4">
            {active.messages.map((m, i) => (
              <div key={i} className={`flex ${m.from === 'me' ? 'justify-end' : ''}`}>
                <div className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm ${m.from === 'me' ? 'bg-royal text-white' : 'bg-white shadow-soft'}`}>{m.text}<p className={`mt-1 text-[10px] ${m.from === 'me' ? 'text-blue-100' : 'text-muted'}`}>{m.time}</p></div>
              </div>
            ))}
            <div ref={endRef} />
          </div>
          <div className="flex gap-2 border-t p-3">
            <input className="input" placeholder="Type a message" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} aria-label="Message" />
            <Button onClick={send} aria-label="Send"><Send size={18} /></Button>
          </div>
        </>)}
      </div>
    </div>
  )
}

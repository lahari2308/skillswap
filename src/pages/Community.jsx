import { useState } from 'react'
import { Heart, MessageCircle, FolderGit2, Flame } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import useAuth from '../hooks/useAuth.js'
import { useApp } from '../context/AppContext.jsx'
import { getUser, GROUPS } from '../data/demoUsers.js'
import { CATEGORIES } from '../data/demoSkills.js'
import Avatar from '../components/Avatar.jsx'
import Button from '../components/Button.jsx'

export default function Community() {
  const { profile } = useAuth()
  const { posts, setPosts, hasMorePosts, loadMorePosts, joinedGroups, setJoinedGroups, toast, blockedIds } = useApp()
  const [filter, setFilter] = useState('All')
  const [text, setText] = useState('')
  const [type, setType] = useState('text')
  const [category, setCategory] = useState('Programming')
  const [openComments, setOpenComments] = useState(null)
  const [comment, setComment] = useState('')

  const publish = () => {
    if (text.trim().length < 5) return toast('Write at least 5 characters.', 'error')
    setPosts([{ id: 'p' + Date.now(), userId: 'me', type, category, text: text.trim(), likes: 0, liked: false, comments: [] }, ...posts])
    setText(''); toast('Post published')
  }
  const like = (id) => setPosts(posts.map((p) => (p.id === id ? { ...p, liked: !p.liked, likes: p.likes + (p.liked ? -1 : 1) } : p)))
  const addComment = (id) => {
    if (!comment.trim()) return
    setPosts(posts.map((p) => (p.id === id ? { ...p, comments: [...p.comments, { by: profile.name, text: comment.trim() }] } : p)))
    setComment('')
  }
  const toggleGroup = (g) => {
    const joined = joinedGroups.includes(g.id)
    setJoinedGroups(joined ? joinedGroups.filter((x) => x !== g.id) : [...joinedGroups, g.id])
    toast(joined ? 'Left ' + g.name : 'Joined ' + g.name)
  }
  const shown = posts.filter((p) => (filter === 'All' || p.category === filter) && !blockedIds.includes(p.userId))
  // Trending = the most liked / commented posts right now (no made-up topics)
  const trending = [...posts].filter((p) => p.likes + p.comments.length > 0).sort((a, b) => (b.likes + b.comments.length) - (a.likes + a.comments.length)).slice(0, 3)

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <h1 className="text-2xl font-extrabold">Community</h1>
        <div className="card space-y-3 p-4">
          <textarea className="input" rows={3} placeholder="Share a thought, question or project..." value={text} onChange={(e) => setText(e.target.value)} aria-label="Create a post" />
          <div className="flex flex-wrap items-center gap-2">
            <select className="input !w-auto" value={type} onChange={(e) => setType(e.target.value)} aria-label="Post type"><option value="text">Text post</option><option value="project">Project share</option></select>
            <select className="input !w-auto" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
            <Button className="ml-auto" onClick={publish}>Post</Button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {['All', ...CATEGORIES].map((c) => <button key={c} onClick={() => setFilter(c)} className={`rounded-full px-3 py-1 text-xs font-semibold ${filter === c ? 'bg-royal text-white' : 'bg-royal-light text-royal'}`}>{c}</button>)}
        </div>
        <AnimatePresence>
          {shown.map((p) => {
            const author = p.userId === 'me' ? { name: profile.name, photo: profile.photo } : getUser(p.userId)
            return (
              <motion.article layout key={p.id} id={'post-' + p.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card p-5">
                <div className="flex items-center gap-3"><Avatar name={author.name} src={author.photo} /><div><p className="font-bold">{author.name}</p><p className="text-xs text-muted">{p.category}</p></div>
                  {p.type === 'project' && <span className="chip ml-auto gap-1"><FolderGit2 size={12} />Project</span>}</div>
                <p className="mt-3 text-sm">{p.text}</p>
                <div className="mt-3 flex gap-4 text-sm">
                  <button onClick={() => like(p.id)} className={`flex items-center gap-1 ${p.liked ? 'text-royal' : 'text-muted'}`} aria-pressed={p.liked}><Heart size={16} fill={p.liked ? 'currentColor' : 'none'} />{p.likes}</button>
                  <button onClick={() => setOpenComments(openComments === p.id ? null : p.id)} className="flex items-center gap-1 text-muted"><MessageCircle size={16} />{p.comments.length}</button>
                </div>
                {openComments === p.id && (
                  <div className="mt-3 space-y-2 border-t pt-3">
                    {p.comments.map((c, i) => <p key={i} className="text-sm"><b>{c.by}:</b> {c.text}</p>)}
                    <div className="flex gap-2"><input className="input" placeholder="Write a comment" value={comment} onChange={(e) => setComment(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addComment(p.id)} /><Button onClick={() => addComment(p.id)}>Send</Button></div>
                  </div>
                )}
              </motion.article>
            )
          })}
        </AnimatePresence>
        {shown.length === 0 && <p className="card p-8 text-center text-muted">No posts in this category yet. Be the first to post.</p>}
        {hasMorePosts && <div className="text-center"><Button variant="secondary" onClick={loadMorePosts}>Show older posts</Button></div>}
      </div>
      <aside className="space-y-4">
        <div className="card p-5"><h2 className="mb-3 flex items-center gap-2 font-bold"><Flame size={18} className="text-royal" />Trending discussions</h2>
          {trending.length === 0 && <p className="text-sm text-muted">Posts with likes and comments will show up here.</p>}
          {trending.map((p) => <button key={p.id} onClick={() => { setOpenComments(p.id); setFilter('All'); document.getElementById('post-' + p.id)?.scrollIntoView({ behavior: 'smooth' }) }} className="block w-full border-b py-2 text-left text-sm last:border-0 hover:text-royal"><span className="line-clamp-2">{p.text}</span><span className="text-xs text-muted">{p.likes} likes · {p.comments.length} comments</span></button>)}</div>
        <div className="card p-5"><h2 className="mb-3 font-bold">Skill discussion groups</h2>
          {GROUPS.map((g) => (
            <div key={g.id} className="flex items-center justify-between border-b py-2 last:border-0"><div><p className="text-sm font-semibold">{g.name}</p><p className="text-xs text-muted">{g.members + (joinedGroups.includes(g.id) ? 1 : 0)} members</p></div>
              <Button variant={joinedGroups.includes(g.id) ? 'secondary' : 'primary'} className="!px-3 !py-1.5" onClick={() => toggleGroup(g)}>{joinedGroups.includes(g.id) ? 'Joined' : 'Join'}</Button></div>
          ))}</div>
      </aside>
    </div>
  )
}

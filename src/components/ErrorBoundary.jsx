import { Component } from 'react'

/** Catches a crash in any page so the whole site does not turn white. Shows a friendly screen instead. */
export default class ErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { error: null } }
  static getDerivedStateFromError(error) { return { error } }
  componentDidCatch(error, info) { console.error('Page crashed:', error, info) }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas p-6">
        <div className="card max-w-md space-y-3 p-8 text-center">
          <h1 className="text-xl font-extrabold">Something went wrong</h1>
          <p className="text-sm text-muted">Sorry, this page hit an unexpected problem. Your data is safe. Reloading usually fixes it.</p>
          <p className="break-words rounded-xl bg-canvas p-2 text-left text-xs text-muted">{String(this.state.error?.message || this.state.error)}</p>
          <div className="flex justify-center gap-2">
            <button className="rounded-xl bg-royal px-4 py-2 text-sm font-semibold text-white" onClick={() => window.location.reload()}>Reload page</button>
            <button className="rounded-xl border border-royal/30 px-4 py-2 text-sm font-semibold text-royal" onClick={() => { window.location.hash = '#/'; window.location.reload() }}>Go to home</button>
          </div>
        </div>
      </div>
    )
  }
}

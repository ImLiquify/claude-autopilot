// Other chats: which of them finished, stopped or wait for an answer, as the Claude app's own list of chats says.
// Pure functions; register.tsx asks the app and stack.tsx draws the notices.

export type ChatKind = 'needs' | 'failed' | 'done'
export type ChatNote = { id: string; title: string; where: string; kind: ChatKind; at: number; link?: string }
export type ChatRow = ChatNote | { id: string; kind: undefined; at: number } // no kind: nothing to say about it (idle, or at work)
export type Hidden = Record<string, { kind: ChatKind; at: number }> // notices closed by the person, in any chat

const KINDS: Record<string, ChatKind> = { needs_input: 'needs', failed: 'failed', unread: 'done' }
export const SAYS: Record<ChatKind, string> = { needs: 'Needs your answer', failed: 'Stopped with an error', done: 'Finished' }
export const RECENT_MS = 24 * 3_600_000 // a chat that finished longer ago is no news; one that waits or failed stays until it moves on
export const CHAT_LINK = /^claude:\/\/claude\.ai\/epitaxy\/local_[\w-]+$/

// The project: the sidebar section, else the folder's name. A chat without a project has a scratch folder, which says nothing.
const place = (group: unknown, cwd: unknown) => {
  const name = (group as { name?: unknown } | null | undefined)?.name
  if (typeof name === 'string' && name.trim()) return name.trim()
  const path = typeof cwd === 'string' ? cwd.replace(/[\\/]\.claude[\\/]worktrees[\\/].*$/, '') : ''
  return /scratch-workspaces/.test(path) ? '' : path.split(/[\\/]/).filter(Boolean).at(-1) ?? ''
}

// undefined: the app could not say, so what is shown stays. A side chat is left out: its parent's row carries its state.
export const parseChats = (text: string): ChatRow[] | undefined => {
  if (/^\s*No other sessions/i.test(text)) return []
  let rows: unknown
  try { rows = JSON.parse(text.slice(text.indexOf('['), text.lastIndexOf(']') + 1)) } catch { return undefined }
  if (!Array.isArray(rows)) return undefined
  return (rows as Record<string, unknown>[]).filter(r => typeof r?.sessionId === 'string' && !r.sideChat && !r.isArchived).map(r => {
    const id = r.sessionId as string, at = Date.parse(String(r.lastActivityAt)) || 0, kind = KINDS[String(r.state)]
    if (!kind) return { id, kind: undefined, at }
    const link = typeof r.link === 'string' && CHAT_LINK.test(r.link) ? r.link : undefined
    return { id, kind, at, title: String(r.title ?? '').replace(/\s+/g, ' ').trim().slice(0, 120) || 'Untitled chat', where: place(r.group, r.cwd).slice(0, 40), ...(link && { link }) }
  })
}

// A closed notice stays closed until that chat has moved on: worked again, or finished once more.
const isHidden = (r: ChatNote, h?: Hidden[string]) => !!h && h.kind === r.kind && (r.kind !== 'done' || h.at === r.at)
export const chatNotes = (rows: readonly ChatRow[], hidden: Hidden, now: number): ChatNote[] =>
  rows.filter((r): r is ChatNote => !!r.kind && (r.kind !== 'done' || now - r.at < RECENT_MS) && !isHidden(r, hidden[r.id])).sort((a, b) => b.at - a.at)
// What is worth keeping of the closed ones. Same object back: nothing to save.
export const keepHidden = (rows: readonly ChatRow[], hidden: Hidden): Hidden => {
  const kept = Object.entries(hidden).filter(([id, h]) => rows.some(r => r.id === id && !!r.kind && isHidden(r as ChatNote, h)))
  return kept.length === Object.keys(hidden).length ? hidden : Object.fromEntries(kept)
}

export const ago = (at: number, now: number) => {
  const min = Math.floor((now - at) / 60_000)
  return min < 1 ? 'just now' : min < 60 ? `${min} min ago` : min < 1440 ? `${Math.floor(min / 60)}h ago` : min < 2880 ? '1 day ago' : `${Math.floor(min / 1440)} days ago`
}

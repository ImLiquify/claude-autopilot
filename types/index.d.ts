export type ApRoute = { family: 'haiku' | 'sonnet' | 'opus'; effort: 'low' | 'medium' | 'high' | 'xhigh'; tier: 'TRIVIAL' | 'NORMAL' | 'HARD' | 'HEAVY'; reason: string; escalated?: boolean }
export type ApWindow = { pct: number; resetsAt?: string }
export type ApView = {
  route: ApRoute | null
  mode: 'auto' | 'opus' | 'sonnet' | 'off'
  five?: ApWindow
  week?: ApWindow
  ctx?: number
  life?: number
  maxEffort?: string // Settings: the highest effort the router may use
  settings?: boolean // Settings row open
  lock?: number
  used?: { model: string; effort?: string }
  now: number
  note?: string
  pose?: 'idle' | 'think' | 'work' | 'sleep' | 'guitar' | 'games' | 'rope' | 'juggle' // the mascot: looking around, thinking, typing, asleep, or playing (L.ACTS)
  mini?: boolean // minimized: only the crab and the session ring show
  off?: boolean // the on/off switch: off, Autopilot leaves prompts, models and effort to the engine (off everywhere, or in this chat)
  allOff?: boolean // switched off in every chat (the shared store's 'off')
  chatOff?: boolean // switched off in this chat only
  slide?: string // the switch just pressed: its knob slides across once
  pending?: { key: string; on: boolean } // a switch drawn in its new state while the press saves
  prefsOpen?: boolean // the settings card (⚙ beside ＋) is expanded
  prefs?: Record<string, boolean | number> // settings: switches (true = on) and sizes in tokens (0 = never)
  offer?: { text: string; why: string; up?: boolean; focus?: string } // a shorten waiting for an answer; up: a move to a stronger model; focus: what the summary keeps
  usageDown?: boolean // usage reads keep failing: old figures show as unavailable
  update?: string // a newer version on GitHub, shown as a notice with an Update button
  notes?: string[] // what changed since this copy's version, from GitHub's CHANGELOG.md
  notesOpen?: boolean // the update notice's "What's new" list is expanded
  updating?: boolean
  why?: string // Settings: the /why text, shown inline while open
  addons?: Record<string, boolean> // add-ons by other authors: installed or not
  addonBusy?: string // the add-on being installed right now
  addonsAsk?: boolean // first run: offer to install the missing add-ons
  cost?: { on: { n: number; sum: number }; off: { n: number; sum: number } } // Settings: the 5-hour share each message took, Autopilot on and off
  clean?: ApClean // the Clean card: scan results, then turn off, then ask to delete
}

export type ApCleanItem = { id: string; kind: 'plugin' | 'skill'; name: string; reason: string; tokens: number; pick: boolean; last?: number }
export type ApClean = {
  phase: 'scanning' | 'list' | 'working' | 'ask' | 'done'; items: ApCleanItem[]; notes: string[]; picked: string[]; off?: string[]; msg?: string
  stats?: { chats: number; start: number; long: number } // this month's chats: how many, the usual start-up size, how many went past 150k
}

declare module 'claude-code' {
  interface PluginState {
    autopilot: { view: ApView }
  }
}

export type ApFamily = 'haiku' | 'sonnet' | 'opus' | 'fable'
export type ApRoute = { family: ApFamily; effort: 'low' | 'medium' | 'high' | 'xhigh'; tier: 'TRIVIAL' | 'NORMAL' | 'HARD' | 'HEAVY'; reason: string; escalated?: boolean }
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
  used?: { model: string; effort?: string; id?: string } // model: as sent; id: the version that answered
  ids?: Partial<Record<ApFamily, string>> // the version each model last answered with, in any chat: the number shown before a reply comes
  newest?: Partial<Record<ApFamily, { id: string; at: number }>> // the version each short name stands for in this app, and when that was asked
  swarm?: { n: number; left: number } // helpers of the running swarm: started, and still working
  pin?: ApFamily // filled in for drawing only, from ApChat
  ready?: boolean // the saved settings are read; false again after a /clear, which empties this state
  now: number
  note?: string
  pose?: 'idle' | 'think' | 'work' | 'sleep' | 'guitar' | 'games' | 'rope' | 'juggle' // the mascot: looking around, thinking, typing, asleep, or playing (L.ACTS)
  mini?: boolean // minimized: only the crab and the session ring show
  off?: boolean // the on/off switch: off, Autopilot leaves prompts, models and effort to the engine (off everywhere, or in this chat)
  allOff?: boolean // switched off in every chat (the shared store's 'off')
  chatOff?: boolean // switched off in this chat only
  slide?: string // the switch just pressed: its knob slides across once
  pending?: { key: string; on: boolean } // a switch drawn in its new state while the press saves
  prefsOpen?: boolean // Settings (⚙ under the bar) is open, in place of the bar's cards
  going?: { from: number } // the desktop: Settings is on its way out of the bar or back into it; from: the bar's height in rows when it set off
  barRows?: number // the desktop: how tall the bar is, in rows of 20 pixels (hooks/size.tsx)
  tab?: string // the section of Settings shown last
  guide?: { step: number; auto?: boolean } // the tour is open at this step; auto: it opened by itself
  glow?: number // the tour was finished: the ? glows until this time; 0: it waits for What's new to be closed
  news?: { version: string; lines: string[]; auto?: boolean; all?: boolean } // the What's new card: what changed in the installed version; all: the whole history, not the first few
  prefs?: Record<string, boolean | number> // settings: switches (true = on) and sizes in tokens (0 = never)
  offer?: { text: string; why: string; up?: boolean; focus?: string; clear?: boolean } // a shorten waiting for an answer; clear: Compact + Clear would clear the chat; up: a move to a stronger model; focus: what the summary keeps
  chats?: { id: string; title: string; where: string; kind: 'needs' | 'failed' | 'done'; at: number; link?: string }[] // other chats that finished or need the person, newest first
  chatsOn?: boolean // the app answers for the other chats: the bell is shown
  chatsHid?: boolean // the bell put the notices away, in every chat; it still counts them
  drafts?: { id: string; title: string; text: string; at: number; link?: string }[] // other chats with an unsent message, newest first: the pencil is shown
  draftsOpen?: boolean // the pencil's list stands over the bar, above the notices (this chat only)
  tray?: 'up' | 'down' // the desktop's notices or drafts stand over the bar, or are on their way out; absent: nothing there
  usageDown?: boolean // usage reads keep failing: old figures show as unavailable
  update?: string // a newer version on GitHub, shown as a notice with an Update button
  notes?: string[] // what changed since this copy's version, from GitHub's CHANGELOG.md
  notesOpen?: boolean // the update notice's "What's new" list is expanded
  updating?: boolean
  updateStep?: string // what the update is doing right now, on its card
  updateReady?: boolean // it is installed; a restart is left
  updateFailed?: 'offline' | 'other' // it did not work: the card offers Try again
  why?: string // Settings: the /why text, shown inline while open
  addons?: Record<string, boolean> // add-ons by other authors: installed or not
  addonBusy?: string // the add-on being installed right now
  addonsAsk?: boolean // first run: offer to install the missing add-ons
  compare?: { since: number; before: { n: number; usd: number; sec: number }[]; now: { n: number; usd: number; sec: number }[] } // Settings: usage and time per message, before and now
  clean?: ApClean // the Clean card: scan results, then turn off, then ask to delete
}

// Kept with the conversation itself, so it comes back when the chat is reopened and never reaches another chat.
export type ApChat = {
  pin?: ApFamily // the model the person locked with ?fable, ?opus, ?sonnet or ?haiku
  off?: boolean // Autopilot is switched off in this chat
  newest?: boolean // this chat runs on a newer version than the one in the app's menu
}

export type ApCleanItem = { id: string; kind: 'plugin' | 'skill'; name: string; reason: string; tokens: number; pick: boolean; last?: number }
export type ApClean = {
  phase: 'scanning' | 'list' | 'working' | 'ask' | 'done'; items: ApCleanItem[]; notes: string[]; picked: string[]; off?: string[]; msg?: string
  stats?: { chats: number; start: number; long: number } // this month's chats: how many, the usual start-up size, how many went past 150k
}

declare module 'claude-code' {
  interface PluginState {
    autopilot: { view: ApView; chat: ApChat }
  }
}

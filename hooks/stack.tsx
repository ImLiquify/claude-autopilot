import type { ClientModule, ClientSurface } from 'claude-code'

// The desktop's notices about other chats, over the bar's box: one card with the others tucked behind it. Pointed at, they fan out into a list; left
// alone, they fold back. They come up from behind the bar, and the bell sends them back there. The pencil's drafts fan out over them, in the same stack. The band stands on the message box and grows upwards, so the front card is the lowest one: it stays under the pointer while the others rise
// out from behind it, and nothing below it moves. All sizes are in rows of 20 pixels and columns of about 7.5.
export type StackItem = { id: string; title: string; says: string; about: string; kind: keyof typeof BADGE; isNew?: boolean; brief?: string } // brief: for a row, in place of what it says
// The app gives these small programs boxes and text, no pictures: a badge is a round box with a sign in it.
const BADGE = { draft: ['✎', '#3f78c9'], done: ['✓', '#2f9a51'], needs: ['?', '#cf7a17'], failed: ['!', '#c8453c'] } as const
// most: how many cards fit when it is fanned out; tuck: a card that is gone went back behind the bar, not away; spread: the person asked for the drafts, so it stays fanned out
type Props = { items: StackItem[]; most: number; tuck?: boolean; spread?: boolean }

export const FRONT = 2.6, ROW = 1.8, GAP = 0.3, PEEK = 0.3, CLEAR = 1.5
export const PAD = 0.7 // the bar's box reaches this far over the bar (the app's own 14 pixels), and hides what is behind it
export const FOOT = PAD + 0.5 // from the bar to the front card: the box's edge and a gap
export const HEAD = 0.5 // the cards reach this far into the app's room above the band
export const TINT = '#8c8c8c1b' // the app's grey for this box, over the page's own colour, in light and dark
export const PILL = '#8c8c8c38' // behind Open, always there: the one thing on a card that looks like a button
const BEHIND = PAD - FRONT - 0.1 // where a card is out of sight behind the bar's box
const TUCKED = 2 // cards that show an edge behind the front one
const INSET = 1.2 // how much narrower each card behind is, on both sides
const NARROW = 60 // columns: below this a row keeps its room for the title; the badge says the rest
const AWAY = 160 // columns: a closed card leaves to the right, past any bar
const REST_MS = 140, LEAVE_MS = 220 // a pointer on its way to the message box does not open it; a short slip off it does not fold it
const RESPONSE = 0.36

// The same spring as grow.tsx: it never overshoots, and turned round halfway it goes on from where it is, at the speed it has.
type Val = { x: number; v: number }
const move = (s: Val, to: number, seconds: number) => {
  const w = (2 * Math.PI) / RESPONSE, d = s.x - to, b = s.v + w * d, fall = Math.exp(-w * seconds)
  s.x = to + (d + b * seconds) * fall
  s.v = (b - w * (d + b * seconds)) * fall
  if (Math.abs(s.x - to) < 0.004 && Math.abs(s.v) < 0.05) { s.x = to; s.v = 0 }
  return s.x === to
}
type Card = { item: StackItem; up: Val; side: Val; tall: Val; off: Val; open: Val; rank: number; gone?: 'away' | 'back' }
type Mem = { cards: Card[]; high: Val; at: number; stops: (() => void)[]; wait?: () => void; isOpen: boolean; isIn: boolean; isSpread?: boolean; closed: Set<string>; down?: string; over?: string }
const mems = new WeakMap<object, Mem>()
const still = (x: number): Val => ({ x, v: 0 })
const n3 = (x: number) => Math.round(x * 1000) / 1000

// Where card number k of n stands. Fanned out, each is a row of its own; folded, the first two behind the front show an edge and the rest hide there.
const place = (k: number, isOpen: boolean) => k === 0 ? { up: FOOT, side: 0, tall: FRONT, open: 1 }
  : isOpen ? { up: FOOT + FRONT + GAP + (k - 1) * (ROW + GAP), side: 0, tall: ROW, open: 1 }
  : { up: FOOT + FRONT - ROW + PEEK * Math.min(k, TUCKED), side: INSET * Math.min(k, TUCKED), tall: ROW, open: 0 }
export const heightOf = (n: number, isOpen: boolean) => n === 0 ? 0
  : isOpen ? FOOT + FRONT + (n - 1) * (ROW + GAP) + CLEAR - HEAD
  : FOOT + FRONT - HEAD + PEEK * Math.min(n - 1, TUCKED)

const Stack: ClientModule<Props, number> = ({ items, most, tuck, spread }, surface: ClientSurface<number>) => {
  const { Box, Text, Button } = surface.elements
  const m: Mem = mems.get(surface) ?? { cards: [], high: still(-1), at: 0, stops: [], isOpen: false, isIn: false, closed: new Set() }
  const isFirst = !mems.has(surface)
  mems.set(surface, m)
  const redraw = () => surface.setState(performance.now())
  const later = (ms: number, fn: () => void) => { m.wait?.(); const stop = surface.every(ms, () => { stop(); m.wait = undefined; fn() }); m.wait = stop }

  // The cards follow the list: a new one rises out of the bar in front of the others, one that left slides away.
  const shown = items.slice(0, Math.max(1, most)), more = items.length - shown.length
  if (spread) m.isOpen = true
  else if (m.isSpread) m.isOpen = m.isIn
  m.isSpread = spread
  if (!shown.length) m.isOpen = false
  // The other list took its place: these go behind the bar and those come out from there. A card closed here slides away.
  const isSwap = shown.length > 0 && !m.cards.some(c => !c.gone && shown.some(i => i.id === c.item.id)), wasEmpty = isSwap || !m.cards.some(c => !c.gone)
  for (const c of m.cards) if (!c.gone && !shown.some(i => i.id === c.item.id)) c.gone = m.closed.delete(c.item.id) ? 'away' : tuck ? 'back' : 'away'
  shown.forEach((item, k) => {
    const had = m.cards.find(c => c.item.id === item.id)
    // Called back on its way out, it turns round where it is.
    if (had) return void Object.assign(had, { item, rank: k, gone: undefined })
    const at = place(k, m.isOpen), rises = wasEmpty ? !isFirst || !!shown[0]!.isNew : (k === 0 && item.isNew) || (item.kind === 'draft' && !isFirst)
    m.cards.push({ item, up: still(rises ? BEHIND : at.up), side: still(at.side), tall: still(at.tall), off: still(0), open: still(at.open), rank: k })
  })
  const live = shown.map(i => m.cards.find(c => c.item.id === i.id && !c.gone)!)
  const goal = heightOf(shown.length, m.isOpen)
  if (isFirst) m.high = still(shown[0]?.isNew ? 0 : goal)

  const step = (seconds: number) => {
    let isThere = move(m.high, goal, seconds)
    for (const c of m.cards) {
      if (c.gone) { isThere = (c.gone === 'away' ? move(c.off, AWAY, seconds) : move(c.up, BEHIND, seconds)) && isThere; continue }
      isThere = move(c.off, 0, seconds) && isThere
      const at = place(live.indexOf(c), m.isOpen)
      for (const k of ['up', 'side', 'tall', 'open'] as const) isThere = move(c[k], at[k], seconds) && isThere
    }
    m.cards = m.cards.filter(c => !c.gone || (c.gone === 'away' ? c.off.x < AWAY * 0.98 : c.up.x > BEHIND + 0.02))
    return isThere
  }
  const now = performance.now()
  if (surface.isMotionReduced) step(60)
  // Worked out as it is drawn, so the steps are as even as the screen's own frames; after a hiccup it goes on, it does not leap.
  const isDone = step(m.stops.length ? Math.min(0.022, (now - m.at) / 1000) : 0)
  m.at = now
  if (isDone) for (const stop of m.stops.splice(0)) stop()
  else if (!m.stops.length) {
    // Three timers a third of a step apart ask often enough for a fast screen (see grow.tsx).
    m.stops.push(surface.every(16, redraw))
    for (const ms of [21, 27]) {
      const wait = surface.every(ms, () => { wait(); if (m.stops.length) m.stops.push(surface.every(16, redraw)) })
      m.stops.push(wait)
    }
  }

  const fan = (isOpen: boolean) => { if (m.isOpen !== isOpen && !m.isSpread) { m.isOpen = isOpen; redraw() } }
  const open = (id: string) => surface.post({ open: id })
  const hide = (ids: string[]) => { for (const id of ids) m.closed.add(id); surface.post({ hide: ids }) }
  const cardAt = (y: number) => { const up = m.high.x + 1 - y; return live.find(c => c.open.x > 0.5 && up >= c.up.x && up <= c.up.x + c.tall.x)?.item.id }
  surface.onPointer(e => {
    const y = e.fine?.y ?? e.y + 0.5
    if (e.type === 'enter' || (e.type === 'move' && !m.isIn)) { m.isIn = true; if (m.isOpen) { m.wait?.(); m.wait = undefined } else if (shown.length) later(REST_MS, () => fan(true)) }
    if (e.type === 'leave') { m.isIn = false; m.down = undefined; if (m.over) { m.over = undefined; redraw() } later(LEAVE_MS, () => fan(false)); return }
    if (e.type === 'enter') return
    const over = cardAt(y)
    if (over !== m.over) { m.over = over; redraw() }
    if (e.type === 'down' && e.button === 'left') m.down = over
    if (e.type === 'up' && e.button === 'left') { if (over && over === m.down) open(over); m.down = undefined }
  })

  const draw = (c: Card, k: number) => {
    const { item } = c, isFront = c.tall.x > (FRONT + ROW) / 2, isRead = c.gone === 'away' || c.open.x > 0.45, [sign, tint] = BADGE[item.kind], isDraft = item.kind === 'draft'
    return (
      <Box key={item.id} position="absolute" bottom={n3(c.up.x)} left={n3(c.side.x + c.off.x)} right={n3(c.side.x - c.off.x)} height={n3(c.tall.x)} flexDirection="row" alignItems="center" gap={1.5}
        overflow="hidden" paddingX={1.5} paddingY={0} borderStyle="round" borderColor={m.over === item.id ? 'promptBorder' : '#80808038'} backgroundColor="userMessageBackground">
        <Box key="tint" position="absolute" top={0} bottom={0} left={0} right={0} backgroundColor={TINT} />
        {isRead && (
          <Box key="badge" flexShrink={0} marginX={isFront ? 0 : 0.265} width={isFront ? 3.2 : 2.67} height={isFront ? 1.2 : 1} alignItems="center" justifyContent="center" padding={0} borderStyle="round" borderColor={tint} backgroundColor={tint}>
            <Text key="s" size={isFront ? 'body' : 'footnote'} weight="bold" color="#ffffff">{sign}</Text>
          </Box>
        )}
        {isRead && (isFront
          ? <Box key="words" flexDirection="column" flexGrow={1} flexShrink={1} minWidth={0}>
              <Text key="t" weight="semibold" wrap="truncate-end">{item.title}</Text>
              <Text key="a" size="footnote" dimColor wrap="truncate-end">{[item.says, item.about].filter(Boolean).join(' · ')}</Text>
            </Box>
          : <Box key="words" flexDirection="row" alignItems="center" gap={1.25} flexGrow={1} flexShrink={1} minWidth={0}>
              <Box key="t" flexShrink={1} minWidth={0}><Text weight="medium" wrap="truncate-end">{item.title}</Text></Box>
              {surface.columns >= NARROW && <Box key="a" flexShrink={isDraft ? 5 : 0} minWidth={0}><Text size="footnote" dimColor wrap="truncate-end">{item.brief ?? item.says}</Text></Box>}
            </Box>)}
        {/* Above the tint, which covers the card: under it a button never feels the pointer. */}
        {isRead && !c.gone && (
          <Box key="acts" position="relative" flexDirection="row" alignItems="center" flexShrink={0} gap={2.5}>
            {k === 0 && !m.isOpen && items.length > 1 && <Button key="more" label={`Show ${items.length - 1} more`} plain dimColor onPress={() => fan(true)}>{`+${items.length - 1}`}</Button>}
            {/* A button round a Box takes the Box's size and round corners, so its highlight under the pointer is a pill, and a circle for the cross. A press anywhere else on the card opens too (onPointer). */}
            <Button key={`open-${item.id}`} label={`${isDraft ? 'Continue' : 'Open'} ${item.title}`} plain onPress={() => open(item.id)}><Box key="pill" height={1.2} paddingX={1.5} paddingY={0} flexDirection="row" alignItems="center" borderStyle="round" borderColor={PILL} backgroundColor={PILL}><Text>{isDraft ? 'Continue' : 'Open'}</Text></Box></Button>
            {!isDraft && <Button key={`hide-${item.id}`} label={`Dismiss ${item.title}`} plain dimColor onPress={() => hide([item.id])}><Box key="disc" width={3.2} height={1.2} alignItems="center" justifyContent="center"><Text dimColor>✕</Text></Box></Button>}
          </Box>
        )}
      </Box>
    )
  }
  // Clearing is for notices only: a draft cannot be taken off from here.
  const notes = items.filter(i => i.kind !== 'draft'), typed = items.length - notes.length
  const counted = [notes.length && `${notes.length} chat${notes.length > 1 ? 's' : ''}`, typed && `${typed} draft${typed > 1 ? 's' : ''}`].filter(Boolean).join(' · ')
  // The app draws a module at least one row tall: that row stands above the cards, and the bar takes it back (a margin of -1 there).
  return (
    <Box height={n3(1 + Math.max(0, m.high.x))} width="100%">
      {m.isOpen && live.length > 0 && m.high.x > goal - 0.6 && (
        <Box key="top" position="absolute" bottom={n3(goal + HEAD - CLEAR + 0.25)} left={0} right={0} height={1} flexDirection="row" justifyContent="space-between" alignItems="center">
          <Box key="n" paddingX={1.5}><Text size="footnote" dimColor>{more > 0 ? `and ${more} more in the sidebar` : counted}</Text></Box>
          {notes.length > 0 && <Box key="c" paddingRight={1.5}><Button key="clear" label={typed ? 'Clear notifications' : 'Clear all'} plain dimColor onPress={() => hide(notes.map(i => i.id))} /></Box>}
        </Box>
      )}
      {[...m.cards.filter(c => c.gone).sort((a, b) => b.rank - a.rank).map(c => draw(c, -1)), ...live.map((c, k) => draw(c, k)).reverse()]}
    </Box>
  )
}

export default Stack

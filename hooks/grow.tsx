import type { ClientModule, ClientSurface } from 'claude-code'

// The desktop bar's height while Settings comes out of it or goes back in. It draws nothing but an empty box that tall: the bar, the card that
// slides over it (see `lift` in panel.ts) and the chat above all follow it, so every part moves in the same frame.
type Props = { low: number; tall: number; open: boolean; going: boolean }
type Mover = { h: number; v: number; at: number; stops: (() => void)[] }

// A spring that never overshoots (Apple's damping 1). It goes on from where it is and at the speed it has, so Done pressed halfway turns it round without a jolt.
const RESPONSE = 0.36
export const spring = (h: number, v: number, to: number, seconds: number) => {
  const w = (2 * Math.PI) / RESPONSE, d = h - to, b = v + w * d, fall = Math.exp(-w * seconds)
  return { h: to + (d + b * seconds) * fall, v: (b - w * (d + b * seconds)) * fall }
}
const NEAR = 0.02 // under half a pixel
// The app lets a timer ask for a new drawing every 16 ms, and draws at most once per screen frame. Three timers, each a third of a step after the last
// (21 and 27 ms are 5 and 11 past a step), ask often enough that a fast screen gets one for every frame. The app stops a mod that sends over 400 messages
// a second; these stay well under that.
const STARTS = [21, 27]

const movers = new WeakMap<object, Mover>()
const Grow: ClientModule<Props, number> = (props, surface: ClientSurface<number>) => {
  const { Box } = surface.elements
  const { low, tall, open, going } = props
  const to = open ? tall : low
  const m = movers.get(surface) ?? { h: to, v: 0, at: 0, stops: [] }
  movers.set(surface, m)
  const land = () => {
    for (const stop of m.stops.splice(0)) stop()
    Object.assign(m, { h: to, v: 0 })
  }
  // At rest it is ready at the right height, so a move starts without a jump.
  if (!going) land()
  else if (surface.isMotionReduced) {
    land()
    surface.post({ landed: open })
  } else {
    // Worked out here, as it is drawn, not when a timer fires: the steps are then as even as the screen's own frames.
    const now = performance.now()
    if (m.stops.length) Object.assign(m, spring(m.h, m.v, to, Math.min(0.022, (now - m.at) / 1000))) // after a hiccup it goes on, it does not leap
    m.at = now
    const isThere = Math.abs(m.h - to) < NEAR && Math.abs(m.v) < 0.5
    if (isThere) {
      land()
      surface.post({ landed: open })
    } else if (!m.stops.length) {
      const ask = () => surface.setState(performance.now())
      m.stops.push(surface.every(16, ask))
      for (const ms of STARTS) {
        const wait = surface.every(ms, () => {
          wait()
          if (!m.stops.length) return
          m.stops.push(surface.every(16, ask))
          ask()
        })
        m.stops.push(wait)
      }
    }
  }
  return <Box height={Math.round(m.h * 1000) / 1000} />
}

export default Grow

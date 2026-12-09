import type { ClientModule } from 'claude-code'

// An invisible layer over a switch picture: a click on the switch (or Enter / Space while it has the focus) asks the hooks module to flip it.
const SwitchHit: ClientModule = (_props, surface) => {
  const { Box } = surface.elements
  surface.onPointer(ev => {
    if (ev.type === 'up' && ev.button === 'left' && ev.x >= 0 && ev.y >= 0 && ev.x < surface.columns && ev.y < surface.rows) surface.post({ press: true })
  })
  surface.onKey(ev => {
    if (ev.key === 'return' || ev.key === 'space' || ev.key === ' ') surface.post({ press: true })
  })
  return <Box width="100%" height="100%" />
}

export default SwitchHit

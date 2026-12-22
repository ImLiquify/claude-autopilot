import type { ClientModule } from 'claude-code'

// Tells the hooks module how tall the bar is, so Settings starts from exactly there and ends exactly there. The app counts whole rows of 20 pixels;
// this strip is drawn SCALE times as tall as the bar (and cut off), so its rows count in half pixels. `known` is what the hooks module has:
// a /clear makes it forget, and it is then told again.
export const SCALE = 40
const Size: ClientModule<{ known: number }> = ({ known }, surface) => {
  const { Box } = surface.elements
  const rows = surface.rows / SCALE
  if (rows > 0.5 && rows !== known) surface.post({ rows })
  return <Box />
}

export default Size

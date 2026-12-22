// The sections of Settings and their icons.
export const SECTIONS = [
  { key: 'main', name: 'General' },
  { key: 'save', name: 'Saving tokens' },
  { key: 'swarm', name: 'Swarms' },
  { key: 'long', name: 'Long chats' },
  { key: 'help', name: 'Alerts' },
  { key: 'tools', name: 'Tools' },
  { key: 'compare', name: 'Before and now' },
] as const
export type Section = (typeof SECTIONS)[number]['key']
// An unknown or old name (kept from an earlier version) opens the first section.
export const sectionOf = (key?: string) => SECTIONS.find(s => s.key === key) ?? SECTIONS[0]

// Line icons (24 x 24). A picture cannot take the page's text colour, so the greys read on light and dark; the open section's is stronger.
const ART: Record<Section, string> = {
  main: '<path d="M4 8h8M17 8h3M4 16h3M12 16h8"/><circle cx="14.5" cy="8" r="2.5"/><circle cx="9.5" cy="16" r="2.5"/>',
  save: '<path d="M13 3.5L5.5 13.5H12l-1 7 7.5-10H12z"/>',
  swarm: '<circle cx="12" cy="5.8" r="2.8"/><circle cx="5.8" cy="18" r="2.5"/><circle cx="18.2" cy="18" r="2.5"/><path d="M12 8.6V12M5.8 15.5V12h12.4v3.5"/>',
  long: '<path d="M7 4.5h10A3 3 0 0 1 20 7.5v6a3 3 0 0 1-3 3h-5l-4.2 3.5V16.5H7a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3z"/>',
  help: '<path d="M6.5 16V10.5a5.5 5.5 0 0 1 11 0V16l1.5 1.8H5zM10 20.5h4"/>',
  tools: '<path d="M14.8 5.2a4.7 4.7 0 0 0-5.9 6L4.3 15.8a2.2 2.2 0 0 0 3.1 3.1l4.6-4.6a4.7 4.7 0 0 0 6-5.9l-2.9 2.9-2.7-.5-.5-2.7z"/>',
  compare: '<path d="M4 20h16M7 16.5V11M12 16.5V5M17 16.5V8.5"/>',
}
export const NAV_ICON = 18
const line = (size: number, color: string, art: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${art}</svg>`
export const navIcon = (key: Section, open: boolean) => line(NAV_ICON, open ? '#d97757' : '#8a8780', ART[key])

// Motion. The browser may hand a picture it has shown before back at the end of its animation, so each press gives its picture a number (`n`).
// A spring that never overshoots (Apple's damping 1), as a CSS easing: `ms` is where it has settled, about 1.2 times its response.
const SPRING = (() => {
  const at = (t: number) => 1 - (1 + 7.5 * t) * Math.exp(-7.5 * t), end = at(1)
  return `linear(${Array.from({ length: 17 }, (_, k) => +(at(k / 16) / end).toFixed(3)).join(',')})`
})()

// The switch in Settings: a solid pill, clay when on. After a press the knob springs across, a little longer while it moves, and the clay fades in or out.
export const PILL_W = 36, PILL_H = 21
export const pillSvg = (on: boolean, slide = false, n = 0) => {
  const [from, mid, to] = on ? [2, 9, 17] : [17, 5, 2]
  return `<svg id="n${n}" xmlns="http://www.w3.org/2000/svg" width="${PILL_W}" height="${PILL_H}" viewBox="0 0 ${PILL_W} ${PILL_H}">${slide ? `<style>
.k{animation:k .32s ${SPRING} both}.c{animation:c .2s ease-out both}
@keyframes k{from{x:${from}px;width:17px}35%{x:${mid}px;width:22px}to{x:${to}px;width:17px}}@keyframes c{from{opacity:${on ? 0 : 1}}to{opacity:${on ? 1 : 0}}}
@media (prefers-reduced-motion:reduce){.k{animation:none}}</style>` : ''}<rect width="${PILL_W}" height="${PILL_H}" rx="10.5" fill="#8a878080"/>${on || slide ? `<rect class="c" width="${PILL_W}" height="${PILL_H}" rx="10.5" fill="#d97757"/>` : ''}<rect class="k" x="${to}" y="2" width="17" height="17" rx="8.5" fill="#fff"/></svg>`
}

// The card, in rows of 20 pixels and columns of about 7.5. The app gives the bar 16 rows before it scrolls, and the card is just under that on every page,
// so the bar keeps its height from section to section. In a narrow window the sections are icons alone.
export const TALL = 15.9, SLIM_BELOW = 64, NAV_WIDE = 23, NAV_SLIM = 6
// Where the card stands while the bar goes from `from` to `tall` rows: its top edge is at the bar's bottom when it sets off and at the bar's top when it
// has landed, and in between exactly as far as the bar is. The app works it out from the bar's height alone, so card and bar can never be a frame apart.
export const lift = (from: number, tall: number) => {
  const percent = Math.ceil((100 * tall) / (tall - from)) // whole numbers only; rounded up, it lands exactly and sets off a hair further down
  return { bottom: -tall * (percent / 100 - 1), height: `${percent}%` }
}

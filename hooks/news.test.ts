import { expect, test } from 'claude-code/testing'
import { HERO, NEWS_HIGH, fitNews, iconName, isFix, newsHero, newsIcon, newsRow } from './news'

test('news: a change becomes a title and a sentence, and one without an opening is all title', () => {
  expect(newsRow('0.29.0: Swarms. When a job is big, Opus plans it.')).toEqual({ version: '0.29.0', title: 'Swarms', text: 'When a job is big, Opus plans it.' })
  expect(newsRow('0.29.0: Fixed: the bar.')).toEqual({ version: '0.29.0', title: 'Fixed', text: 'The bar.' })
  expect(newsRow('…and 3 more on GitHub')).toEqual({ version: '', title: '…and 3 more on GitHub', text: '' })
  expect([isFix('Fixed'), isFix('A fixed level')]).toEqual([true, false])
})

test('news: the icon follows the title first, then the text, and there is always one', () => {
  expect(['Fixed', 'Swarms', 'Lock a model in one chat', 'Look back at older updates', 'A tour', 'Settings has tabs', 'Always the newest version'].map(t => iconName(t)))
    .toEqual(['fix', 'swarm', 'lock', 'past', 'tour', 'settings', 'model'])
  expect([iconName('Better', 'uses fewer tokens'), iconName('Hello', 'there')]).toEqual(['save', 'new'])
  expect(newsIcon('swarm')).not.toBe(newsIcon('fix'))
  expect(newsIcon('nothing')).toBe(newsIcon('new'))
})

test('news: the picture names the version, plays once, and rests on it when motion is reduced', () => {
  for (const flat of [false, true]) {
    const svg = newsHero('0.32.0', flat), [w, h] = flat ? HERO.flat : HERO.tall
    expect(svg).toContain(`width="${w}" height="${h}"`)
    expect(svg).toContain('>0.32.0</text>')
    expect(svg).toContain('prefers-reduced-motion: reduce){*{animation:none!important}}')
    expect(/\.(ic|pg|fl|nm|sb|tk)\{[^}]*infinite/.test(svg)).toBe(false)
  }
  expect(newsHero('<b>1.2')).toContain('>1.2</text>')
})

test('news: the card stays short enough for the band at every width, with smaller text where it has to', () => {
  const long = { title: 'On a notice, Open and the cross now light up under your pointer too (a pill and a circle), and Open sits a little further from the cross', text: '' }
  const short = { title: 'Swarms', text: 'When a job is big, Opus plans it, helpers do the parts side by side and the result is checked.' }
  for (const rows of [[short], [long], [short, short, short, short], [long, long, long, long], [short, long, short, long]])
    for (let cols = 40; cols <= 140; cols++) {
      const fit = fitNews(cols, rows)
      expect([cols, fit.height <= NEWS_HIGH, fit.count >= 1]).toEqual([cols, true, true])
    }
  expect([fitNews(140, [short, short]).head, fitNews(140, [short, short]).hero]).toEqual(['title', HERO.tall[0]])
  expect([fitNews(71, [long, long, long]).head, fitNews(60, [long, long, long, long]).head]).toEqual(['title', 'heading'])
  expect(fitNews(71, [long, long, long]).count).toBe(3)
})

import { choosePalettes as p } from '@bpcharts/theme-choose'

/*
 * 心情反應、星等與頻道圖示，輸出為 SVG data URI，供圖層的 <image> 及宿主的 <img> 使用，
 * 不依賴宿主字型，匯出 PNG 時也能保留。
 * - 心情反應：BPCharts 自繪，底色取自 choosePalettes.reactions。
 * - 星等與頻道：路徑取自 Lucide 1.94.0（ISC 授權），授權聲明見套件的 THIRD_PARTY_NOTICES.md：
 *   star ← star、star-half ← star-half、news ← newspaper、facebook ← users、instagram ← camera、
 *   forum ← messages-square、blog ← pen-line、youtube ← circle-play。
 *   頻道以通用圖示表示，不使用平台標誌。
 */

const uri = (body: string) =>
  'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">' + body + '</svg>')
const line = (d: string, color: string, width = 2) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`
const solid = (d: string, color: string) => `<path d="${d}" fill="${color}"/>`

// 心情反應：圓形底色加白色五官，24 × 24。
const face = (color: string, ...parts: string[]) => uri(`<circle cx="12" cy="12" r="12" fill="${color}"/>` + parts.join(''))
const white = '#FFFFFF'
const dark = '#5C4413'
const eyes = (color: string) => solid('M7.6 10a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0-2.6 0M13.8 10a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0-2.6 0', color)
const r = p.reactions
const reactions = {
  like: face(
    r.like,
    solid('M5.8 11.2h2.6v7.3H5.8zM9.6 18.5v-6.9l2.9-4.6c.5-.8 1.8-.5 1.8.5l-.3 3.3h3.6c.9 0 1.6.8 1.4 1.7l-1.2 4.8c-.2.7-.8 1.2-1.5 1.2z', white)
  ),
  wow: face(
    r.wow,
    line('M7.2 7.4q1.6-1.4 3.2 0M13.6 7.4q1.6-1.4 3.2 0', white, 1.5),
    solid('M7.9 10.6a1.1 1.4 0 1 0 2.2 0a1.1 1.4 0 1 0-2.2 0M13.9 10.6a1.1 1.4 0 1 0 2.2 0a1.1 1.4 0 1 0-2.2 0', white),
    solid('M9.8 16.4a2.2 2.7 0 1 0 4.4 0a2.2 2.7 0 1 0-4.4 0', white)
  ),
  ha: face(
    r.ha,
    line('M7.4 10.4q1.4-2 2.8 0M13.8 10.4q1.4-2 2.8 0', white, 1.6),
    solid('M6.8 13.2h10.4a5.2 5.2 0 0 1-10.4 0z', white)
  ),
  love: face(
    r.love,
    solid('M12 18.6l-1.1-1C7.3 14.4 5.4 12.6 5.4 10.2c0-2 1.6-3.5 3.5-3.5 1.2 0 2.3.6 3.1 1.5.8-.9 1.9-1.5 3.1-1.5 2 0 3.5 1.5 3.5 3.5 0 2.4-1.9 4.2-5.5 7.4z', white)
  ),
  cry: face(
    r.cry,
    eyes(white),
    line('M8.6 17.2q3.4-2.8 6.8 0', white, 1.6),
    solid('M16.6 12.4q1.7 2.4 0 3.5q-1.7-1.1 0-3.5z', '#D6ECF5')
  ),
  angry: face(
    r.angry,
    line('M6.8 7.6l3.4 1.6M17.2 7.6l-3.4 1.6', dark, 1.6),
    eyes(dark),
    line('M8.6 17q3.4-2.4 6.8 0', dark, 1.6)
  )
}

// 星等：填色、半星與空星共用同一個星形外框。
const starPath =
  'M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z'
const halfPath =
  'M12 18.338a2.1 2.1 0 0 0-.987.244L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16l2.309-4.679A.53.53 0 0 1 12 2z'
const stars = {
  star: uri(solid(starPath, p.star) + line(starPath, p.star)),
  'star-half': uri(solid(halfPath, p.star) + line(starPath, p.star)),
  'star-empty': uri(line(starPath, p.star))
}

// 頻道：灰色線條圖示。
const muted = '#828282'
const channels = {
  news: uri(
    line(
      'M15 18h-5M18 14h-8M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0v-9a2 2 0 0 1 2-2h2M11 6h6a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1h-6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z',
      muted
    )
  ),
  facebook: uri(
    line('M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M16 3.128a4 4 0 0 1 0 7.744M22 21v-2a4 4 0 0 0-3-3.87M5 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0', muted)
  ),
  instagram: uri(
    line(
      'M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4zM9 13a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
      muted
    )
  ),
  forum: uri(
    line(
      'M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2zM20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1',
      muted
    )
  ),
  blog: uri(
    line(
      'M13 21h8M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z',
      muted
    )
  ),
  youtube: uri(
    line('M9 9.003a1 1 0 0 1 1.517-.859l4.997 2.997a1 1 0 0 1 0 1.718l-4.997 2.997A1 1 0 0 1 9 14.996zM2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0', muted)
  )
}

export const assets = { ...reactions, ...stars, ...channels }

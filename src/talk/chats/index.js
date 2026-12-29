// Each villager's conversations, one file each, fetched the first time she comes near them.
export const files = {
  baker: () => import('./kiko.js'),
  cook: () => import('./daikichi.js'),
  grandma: () => import('./fuku.js'),
  grandpa: () => import('./ishi.js'),
  'yukata lady': () => import('./shizuka.js'),
  'basket girl': () => import('./hana.js'),
  mother: () => import('./aiko.js'),
  postman: () => import('./tanabe.js'),
  scholar: () => import('./hoshino.js'),
  'old lady': () => import('./ume.js'),
  'big sister': () => import('./natsu.js'),
  toddler: () => import('./momo.js'),
}
const ready = {}
export const chatsOf = key => ready[key]
export function loadChats(key) {
  if (ready[key] || !files[key]) return
  ready[key] = null
  files[key]().then(m => { ready[key] = m.default }, () => { delete ready[key] })
}

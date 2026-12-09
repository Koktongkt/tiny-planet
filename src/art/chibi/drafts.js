// Chibi villager previews in the dev views (Grandma Fuku, Professor Hoshino, Grandpa Ishi, Gonta, Hana, Kiko, Daikichi), only with ?dev=chibi-drafts.
// All seven ship in the game (App.jsx renders them for the grandma / grandpa / scholar / fisherman / basket girl / baker / cook walkers); the flag only adds them to the dev views:
//   ?view=charstudio&dev=chibi-drafts&char=fuku
//   ?view=charstudio&dev=chibi-drafts&char=hoshino
//   ?view=charstudio&dev=chibi-drafts&char=ishi
//   ?view=charstudio&dev=chibi-drafts&char=hana
//   ?view=charstudio&dev=chibi-drafts&char=kiko
//   ?view=charstudio&dev=chibi-drafts&char=daikichi
//   ?view=charstudio&dev=chibi-drafts&char=tanabe
//   ?view=charstudio&dev=chibi-drafts&char=momo   (approved: in the game for the toddler walker)
//   ?view=charstudio&dev=chibi-drafts&char=natsu  (Momo's big sister in the game)
//   ?view=charstudio&dev=chibi-drafts&cast=siblings&life (paired fumble, hop and discovery)
//   ?view=charstudio&dev=chibi-drafts&cast
//   ?view=lineup&dev=chibi-drafts

export const CHIBI_DRAFT_DEV = 'chibi-drafts'

const DRAFT_OF = { 'yukata lady': 'shizuka', shizuka: 'shizuka', cook: 'daikichi', daikichi: 'daikichi', fisherman: 'gonta', gonta: 'gonta', grandma: 'fuku', fuku: 'fuku', scholar: 'hoshino', hoshino: 'hoshino', grandpa: 'ishi', ishi: 'ishi', 'basket girl': 'hana', hana: 'hana', baker: 'kiko', kiko: 'kiko', postman: 'tanabe', tanabe: 'tanabe', toddler: 'momo', momo: 'momo', 'big sister': 'natsu', natsu: 'natsu' }

export function draftsEnabled(search = '') {
  return new URLSearchParams(search).get('dev') === CHIBI_DRAFT_DEV
}

// Draft id ('fuku' | 'hoshino' | 'ishi' | 'hana' | 'kiko' | 'daikichi') when the flag is on and this name is one of the drafts. Otherwise null,
// so the caller keeps the shipped villager.
export function chibiDraftName(name, search = '') {
  if (!draftsEnabled(search)) return null
  return DRAFT_OF[name] ?? null
}

// Villagers whose chibi look KT has approved for the game: drawn for everyone, no flag. (name -> chibi id)
const LIVE_OF = { baker: 'kiko' }
export function chibiLiveName(name) {
  return LIVE_OF[name] ?? null
}

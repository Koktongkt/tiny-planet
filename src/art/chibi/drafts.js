// Chibi villager previews in the dev views (Grandma Fuku, Professor Hoshino, Grandpa Ishi, Gonta, Hana), only with ?dev=chibi-drafts.
// Hana (the 'basket girl' flower picker) is studio-only: the game never selects her.
// All four ship in the game (App.jsx renders them for the grandma / grandpa / scholar / fisherman walkers); the flag only adds them to the dev views:
//   ?view=charstudio&dev=chibi-drafts&char=fuku
//   ?view=charstudio&dev=chibi-drafts&char=hoshino
//   ?view=charstudio&dev=chibi-drafts&char=ishi
//   ?view=charstudio&dev=chibi-drafts&char=hana
//   ?view=charstudio&dev=chibi-drafts&cast
//   ?view=lineup&dev=chibi-drafts

export const CHIBI_DRAFT_DEV = 'chibi-drafts'

const DRAFT_OF = { fisherman: 'gonta', gonta: 'gonta', grandma: 'fuku', fuku: 'fuku', scholar: 'hoshino', hoshino: 'hoshino', grandpa: 'ishi', ishi: 'ishi', 'basket girl': 'hana', hana: 'hana' }

export function draftsEnabled(search = '') {
  return new URLSearchParams(search).get('dev') === CHIBI_DRAFT_DEV
}

// Draft id ('fuku' | 'hoshino' | 'ishi' | 'hana') when the flag is on and this name is one of the drafts. Otherwise null,
// so the caller keeps the shipped villager.
export function chibiDraftName(name, search = '') {
  if (!draftsEnabled(search)) return null
  return DRAFT_OF[name] ?? null
}

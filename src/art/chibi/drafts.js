// The character studio and lineup enable these models with ?dev=chibi-drafts.
// All six ship in the game (App.jsx renders them for their walkers); the flag only adds them to the dev views.
//   ?view=charstudio&dev=chibi-drafts&char=fuku
//   ?view=charstudio&dev=chibi-drafts&char=hoshino
//   ?view=charstudio&dev=chibi-drafts&char=ishi
//   ?view=charstudio&dev=chibi-drafts&char=hana
//   ?view=charstudio&dev=chibi-drafts&char=daikichi
//   ?view=charstudio&dev=chibi-drafts&cast
//   ?view=lineup&dev=chibi-drafts

export const CHIBI_DRAFT_DEV = 'chibi-drafts'

const DRAFT_OF = { cook: 'daikichi', daikichi: 'daikichi', fisherman: 'gonta', gonta: 'gonta', grandma: 'fuku', fuku: 'fuku', scholar: 'hoshino', hoshino: 'hoshino', grandpa: 'ishi', ishi: 'ishi', 'basket girl': 'hana', hana: 'hana' }

export function draftsEnabled(search = '') {
  return new URLSearchParams(search).get('dev') === CHIBI_DRAFT_DEV
}

// Resolve a studio name or walker role when draft previews are enabled,
// so the caller keeps the shipped villager.
export function chibiDraftName(name, search = '') {
  if (!draftsEnabled(search)) return null
  return DRAFT_OF[name] ?? null
}

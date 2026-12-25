// Phones, upright or on their side, show one Cloud pocket page at a time. Roomier screens show a list with a card beside it.
// The same sizes as the desktop rules in pocket.css and pages.css.
import { useSyncExternalStore } from 'react'
const small = typeof matchMedia === 'undefined' ? null : matchMedia('(max-width:740px),(max-height:520px)')
const watch = fn => { small?.addEventListener('change', fn); return () => small?.removeEventListener('change', fn) }
export const usePocket = () => useSyncExternalStore(watch, () => !!small?.matches)

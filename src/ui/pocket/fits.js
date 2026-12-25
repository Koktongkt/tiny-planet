// Which screens get the Cloud pocket pages instead of the desktop satchel: phones, upright or on their side.
import { useSyncExternalStore } from 'react'
const small = typeof matchMedia === 'undefined' ? null : matchMedia('(max-width:670px),(max-height:520px)')
const watch = fn => { small?.addEventListener('change', fn); return () => small?.removeEventListener('change', fn) }
export const usePocket = () => useSyncExternalStore(watch, () => !!small?.matches)

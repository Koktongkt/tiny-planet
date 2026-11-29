// ?trees=old: draw today's trees (round lumps, cone firs, the old camphors and giant tree) instead of the house-style
// tree family placed by region. For side-by-side review and as a quick fallback.
export const TREES_OLD = typeof location !== 'undefined' && new URLSearchParams(location.search).get('trees') === 'old'

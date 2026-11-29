// ?veg=old: draw the old wild plants (lawn tufts, ball-head wildflowers, edge ferns / shrubs / tall grass, meadow and
// forest ferns) instead of the house-style vegetation layer. For side-by-side review and as a quick fallback.
export const VEG_OLD = typeof location !== 'undefined' && new URLSearchParams(location.search).get('veg') === 'old'

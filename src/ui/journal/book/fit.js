// The journal book is laid out in its art's own pixels (1448x1086) and scaled to fit, like the Bag satchel.
// Below MIN_SCALE (portrait phones) it is too small to read: J opens the Journal page of the phone's satchel and Recipes the old Recipe Book.
export const W = 1448, H = 1086, MIN_SCALE = 0.5
export const bookScale = (w, h) => Math.min(1, (w - 16) / W, (h - 16) / H)
export const bookFits = () => typeof innerWidth !== 'undefined' && bookScale(innerWidth, innerHeight) >= MIN_SCALE
/** one art file per screen (the sharp one at 1.5x+), so the preload and the book always use the same image */
export const artFor = (dpr, one, two) => ((dpr || 1) >= 1.5 ? two : one)

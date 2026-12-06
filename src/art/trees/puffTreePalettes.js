// Foliage overrides for makeProp('puffTree', { pal: PUFF_TREE_PALETTES.sage })
// and k.use('puffTree', transform, { pal: PUFF_TREE_PALETTES.sage }).
// The cottage recipe supplies bark and ink. leaf2 is the deeper cluster colour,
// leaf3 the lighter one. Keep all three together when adding a new palette.
const foliage = (leaf, leaf2, leaf3) => Object.freeze({ leaf, leaf2, leaf3 })

export const PUFF_TREE_PALETTES = Object.freeze({
  cottage: foliage('#a2cc4a', '#8fbd3f', '#b6d963'),
  sage: foliage('#99b96c', '#84a45a', '#b0cb83'),
  honey: foliage('#b9c650', '#a2b044', '#ccd573'),
  fern: foliage('#81ad57', '#70994c', '#9ac56c'),
})

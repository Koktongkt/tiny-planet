import { PUFF_TREE_PALETTES } from './puffTreePalettes.js'

// Crown proportions are relative to the existing cottage crown and branch fork.
const shape = (crownWidth, crownHeight) => Object.freeze({ crownWidth, crownHeight })
export const PUFF_TREE_SHAPES = Object.freeze({
  cottage: shape(1, 1),
  spreading: shape(1.12, 0.93),
  upright: shape(0.94, 1.10),
})

const wood = (bark, bark2) => Object.freeze({ bark, bark2 })
export const PUFF_TREE_BARK = Object.freeze({
  cottage: wood('#cf8a54', '#b87545'),
  chestnut: wood('#a36c49', '#895638'),
  weathered: wood('#b59a7d', '#998067'),
})

function preset(collection, name) {
  if (!Object.hasOwn(collection, name)) throw new RangeError('Unknown puffy tree preset: ' + name)
  return collection[name]
}

// Compatible with both makeProp and the yard's batched builder.use.
export function puffTreeOptions({ shape = 'cottage', bark = 'cottage', foliage = 'cottage', ...options } = {}) {
  return {
    ...options,
    ...preset(PUFF_TREE_SHAPES, shape),
    pal: { ...preset(PUFF_TREE_PALETTES, foliage), ...preset(PUFF_TREE_BARK, bark) },
  }
}

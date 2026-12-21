// Numeric rendering and contact data only. The development catalogue reads
// these same records without pulling models or the fish table into startup.
export const animalInk = '#4a3a35'
const hull = (width, colour = animalInk) => Object.freeze({ width, colour })
export const hulls = Object.freeze({
  pet: hull(.0019), // B, before the shared head/body projection adjustment
  sheep: hull(.0013), smallMammal: hull(.00105, '#674337'),
  songbird: hull(.00066, '#624033'), gull: hull(.00125),
  crab: hull(.0011, '#633b33'), duck: hull(.00245, '#805331'),
  duckling: hull(.00185, '#8c4a1a'), turtle: hull(.00162, '#594328'),
  frog: hull(.00128, '#594328'), dragonfly: hull(.00087, '#544039'),
})

// These are existing actor-space radii in world units, separate from visual
// scale, landing pads, and interaction reach. Never add a second collider.
export const footprints = Object.freeze({
  dog: .142, cat: .102, sheep: .168, smallSheep: .128, bird: .044, duck: .081,
})
export const butterflySpan = .056
export const hopperLength = .045

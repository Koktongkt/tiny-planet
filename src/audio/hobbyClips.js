// The pose clocks in animation/hobby.js and animation/moments.js own each contact.
// Borrow matching clips from the session's existing decoded banks.


// name in the bank, level, Animals output. “mew” is the gull on Gonta’s arm.
// Sachi’s planting song is a separate performance from the birdsong in fauna.
export const recordedHobbies = {
  chirp: ['song', .17, true], nibble: ['nut', .12, true], mew: ['gull', .16, true],
  croak: ['croak', .18, true], peep: ['peep', .16, true], wing: ['wing', .17, true],
  meow: ['meow', .2, true], purr: ['purr', .16, true],
  caw: ['caw', .15, true], buzz: ['buzz', .085, true], hive: ['hive', .075, true],
  splash: ['splash', .23], slap: ['wet', .18], dip: ['wet', .14],
  munch: ['munch', .17], crunch: ['munch', .2], glass: ['cup', .13],
  whisk: ['stir', .13], fizz: ['sizzle', .19],
  page: ['paper', .2], shuffle: ['paper', .14], brush: ['write', .17],
  bounce:['knock',.21], swish:['cloth',.14], tap:['bead',.12], shh:['breath',.074], hum:['hum',.09],
  crackle:['split',.1], sip:['sip',.11], slurp:['sip',.15], click:['bead',.085],
  snore:['snore',.093], carve:['saw',.075], growl:['pretend',.11], snip:['snip',.14],
  rustle:['leaf',.15], snap:['twig',.15], lilt:['hum',.08], puff:['breath',.08],
  flap:['cloth',.1], huff:['huff',.082], flutter:['paper',.11], grind:['grind',.13],
  shiver:['sniff',.095], sniff:['sniff',.1], choo:['sneeze',.12], patter:['knock',.08],
  reed:['flute',.08], yawn:['yawn',.09], rawr:['pretend',.1], drip:['drip',.13],
  clack:['bead',.105], clatter:['metal',.085], creak:['pulley',.055], pop:['bead',.12],
  cork:['log',.12], twang:['pluck',.08], whirr:['whirr',.06], flute:['flute',.075],
  whet:['grind',.095], song:['hum',.09], string:['pluck',.085], sift:['sand',.105],
  poof:['cloth',.09], boo:['giggle',.1], bellows:['breath',.08], honey:['drops',.08],
  bzz:['beeplay',.095], rattle:['metal',.075], sticky:['wet',.09], bead:['bead',.08],
  tins:['metal',.085], spin:['whirr',.045],
}
// Cut long takes before the next contact. In particular, a knitting needle
// shouldn't ring through the following stitch.
const windows = { purr:1.9, wing:.52, buzz:1.1, hive:2.3, caw:1.05, whisk:.445,
  click:.098, clack:.12, bead:.1, tap:.16, carve:.37, patter:.16, puff:.46, flap:.42 }
export function hobbyClips(ctx, sample) {
  return {
    take(name) {
      if (!Object.hasOwn(recordedHobbies,name)) return
      const [id, level, animal] = recordedHobbies[name]
      const clip = sample?.(id)
      if (!clip) return
      const duration = Math.min(clip.duration, windows[name] ?? Infinity)
      return { ...clip, level, animal, duration, fade: name === 'purr' || duration < clip.duration }
    }
  }
}

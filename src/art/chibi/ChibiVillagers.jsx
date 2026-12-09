import Shizuka from './ChibiShizuka.jsx'
// DRAFT — studio / lineup previews of the chibi cast (Fuku, Hoshino, Ishi, Gonta, Hana, Kiko, Daikichi, Tanabe). The game does not render this
// chunk: each villager ships through App.jsx in its own lazy chunk.
import React from 'react'
import { ChibiFuku } from './ChibiFuku.jsx'
import { ChibiHoshino } from './ChibiHoshino.jsx'
import { ChibiIshi } from './ChibiIshi.jsx'

import { ChibiGonta } from './ChibiGonta.jsx'
import { ChibiHana } from './ChibiHana.jsx'
import { ChibiKiko } from './ChibiKiko.jsx'
import { ChibiDaikichi } from './ChibiDaikichi.jsx'
import { ChibiTanabe } from './ChibiTanabe.jsx'
import { ChibiMomo } from './ChibiMomo.jsx'
import { ChibiNatsu } from './ChibiNatsu.jsx'

export { ChibiHana, ChibiGonta, ChibiKiko, ChibiFuku, ChibiHoshino, ChibiIshi }
const MAP = { 'yukata lady': Shizuka, shizuka: Shizuka, cook: ChibiDaikichi, daikichi: ChibiDaikichi, fisherman: ChibiGonta, gonta: ChibiGonta, grandma: ChibiFuku, scholar: ChibiHoshino, fuku: ChibiFuku, hoshino: ChibiHoshino, grandpa: ChibiIshi, ishi: ChibiIshi, hana: ChibiHana, 'basket girl': ChibiHana, baker: ChibiKiko, kiko: ChibiKiko, postman: ChibiTanabe, tanabe: ChibiTanabe, toddler: ChibiMomo, momo: ChibiMomo, 'big sister': ChibiNatsu, natsu: ChibiNatsu }

export function ChibiVillager({ name, st, scale = 0.8, res }) {
  const C = MAP[name]
  return C ? <C st={st} scale={scale} res={res} /> : null
}
export default ChibiVillager

// Everybody's day, by the name in villagers.js. How to add a villager: docs/characters/village-diary.md
import { daikichi } from './daikichi.js'
import { hana } from './hana.js'
import { fuku, ishi } from './fukuIshi.js'
import { kiko } from './kiko.js'
import { shizuka } from './shizuka.js'
import { hoshino } from './hoshino.js'
import { ume } from './ume.js'
import { natsu, momo } from './siblings.js'
import { gonta, oharu } from './gontaOharu.js'
import { mina, kenta, jiro, sellers } from './harbour.js'
import { tetsuo, sachi, yui } from './tetsuoSachi.js'

export const days = {
  cook: daikichi, 'yukata lady': shizuka, 'old lady': ume, 'basket girl': hana,
  grandma: fuku, grandpa: ishi, baker: kiko, fisherman: gonta, fishwife: oharu, 'sailor girl': mina, 'dock boy': kenta,
  farmer: tetsuo, 'farm wife': sachi, scholar: hoshino, 'big sister': natsu, toddler: momo,
}
export { jiro, yui, sellers }

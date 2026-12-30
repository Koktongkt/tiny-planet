import React from 'react'
import Seller from '../src/characters/villagers/HarbourSellers.jsx'
import { Character } from '../src/GhibliPerson.jsx'
import { ChibiNatsu as Natsu } from '../src/characters/villagers/ChibiNatsu.jsx'
import { ChibiMomo as Momo } from '../src/characters/villagers/ChibiMomo.jsx'
import { ChibiHana as Hana } from '../src/characters/villagers/ChibiHana.jsx'
import { Mitsuki, Koharu } from '../src/characters/villagers/BeeFamily.jsx'
import Masaru from '../src/characters/villagers/Masaru.jsx'
import Yui from '../src/characters/villagers/ChibiYui.jsx'
import { Tetsuo,Sachi } from '../src/characters/villagers/ChibiFarmers.jsx'
import { Genji,Suzu } from '../src/characters/villagers/ChibiMillFamily.jsx'
import Oharu from '../src/characters/villagers/ChibiOharu.jsx'
import { ChibiGonta as Gonta } from '../src/characters/villagers/ChibiGonta.jsx'
import Kiko from '../src/characters/villagers/ChibiKiko.jsx'
import { ChibiDaikichi as Daikichi } from '../src/characters/villagers/ChibiDaikichi.jsx'
import { ChibiTanabe as Tanabe } from '../src/characters/villagers/ChibiTanabe.jsx'
import { ChibiHoshino as Hoshino } from '../src/characters/villagers/ChibiHoshino.jsx'
import { ChibiFuku as Fuku } from '../src/characters/villagers/ChibiFuku.jsx'
import { ChibiIshi as Ishi } from '../src/characters/villagers/ChibiIshi.jsx'

const Mio=props=>React.createElement(Seller,{...props,fish:true})
const Nagi=props=>React.createElement(Seller,{...props,fish:false})
export const models = {Mitsuki,Koharu,Masaru,Mio,Nagi,Aiko:Character,Kenta:Character,Natsu,Momo,Hana,Yui,Tetsuo,Sachi,Genji,Suzu,Oharu,Gonta,Kiko,Daikichi,Tanabe,Hoshino,Fuku,Ishi}
export const scales = {Aiko:.8,Kenta:.8,Oharu:1.002,Tetsuo:1.05,Sachi:1.10,Kiko:.8}

// Stage C live wiring (lazy chunk, loaded by the game UI right after Stage B's live.js): seasons + weather hooks on
// window.__T, the train schedule + rides, fishing species rolls + catch log, journal + museum + ruins dig spots, photo
// mode (free camera, capture, album), and the first-day tutorial. Rules live in the pure modules next to this file
// (unit-tested); this file applies them to the game state. Debug/tests: window.__sc.
import * as THREE from 'three'
import { G, emit, toast, add, take, count, DAY_HOOKS } from '../game/store.js'
import { ITEMS } from '../game/items.js'
import { fishName } from '../game/itemsC.js'
import * as W from './weather.js'
import * as F from './fish.js'
import * as Tr from './train.js'
import * as C from './collection.js'
import { zoomRef } from '../camInput.js'
import * as Tu from './tutorial.js'
import * as Ph from './photo.js'
import { cancelCapture, requestCapture, releaseCanvas, downloadPhoto } from '../ui/photo/capture.js'
import { WEATHER, periodAt, TALK } from '../talk/state.js'
import { TRAIN, TRAIN_STOPS } from '../world/village.js'
import { T } from '../common.jsx'
import { HOME } from '../home/state.js'
import { CAM } from '../touch.jsx'
import { wind, R, dir, height } from '../world.js'
import {stations,startService} from './railService.js'
import {platformPosition,stopIds} from '../world/ridePreview.js'
import { railLat,liveRail,railTour } from '../world/railway.js'
import { SB } from './live.js'
// the new relics' bag icons (Studio): loaded on first use — once she owns a relic (save or a dig); journal / museum register their own
let relicIcons = null
const needRelicIcons = () => relicIcons || (relicIcons = import('../art/museum/icons.jsx').then(m => { m.registerRelicIcons(); emit() }))
const S = () => G.s
const rotA = () => (window.__rot ? window.__rot.a : 0.4)
const nm = (id) => (ITEMS[id] && ITEMS[id].name) || id

// ---------- seasons + weather (10 Hz) ----------
WEATHER.rain = W.isRainDay; WEATHER.day = -1
const tickWeather = () => { W.applyTo(T, rotA()) }
tickWeather()

// ---------- train ----------
export const SCH = liveRail ? railTour : Tr.buildSchedule(TRAIN_STOPS), TS = { lon: 0, stop: null }
if(!liveRail)TRAIN.fn = (t) => Tr.trainState(SCH, t + SC.toff, TS).lon // toff: test / debug time shift
export const STOP_NAME = liveRail?Object.fromEntries(stations.map(s=>[s.id,s.name])):{ village: 'Lakeside (village)', forest: 'Forest Edge (ruins)' }
// platform: a step north of the rails (toward the lake / ruins paths), beside the coast ring (world/railway.js)
export const platformN = (id) => { if(liveRail)return platformPosition(id); const s = TRAIN_STOPS.find(x => x.id === id); return dir(railLat(s.lon) + 0.3 / R, s.lon) }
export const RIDE = { riding: false, from: null, to: null, progress: 0, cost: 0, car: 3, seat: 0.09, seatTop: .128, seatZ: -.012, pin: null } // car/seat: TrainC sets Studio's RIDE_SEAT
window.__scRide = RIDE
const service=liveRail?startService(RIDE,TS):null
const nextArrival = (id) => { const t = wind.time.value + SC.toff; for (let k = 0; k < SCH.period; k += 0.5) { if (Tr.trainState(SCH, t + k, _ns).stop === id) return k } return SCH.period }
const _ns = {}
export function stationPrompt(id) {
  if(service)return service.prompt(id)
  const here = TS.stop === id && !RIDE.riding, to = TRAIN_STOPS.find(s => s.id !== id).id
  if (!here) { const k = Math.ceil(nextArrival(id)); return { icon: 'clock', verb: 'Station:', name: `${STOP_NAME[id]} — next train in ${k > 60 ? Math.floor(k / 60) + 'm ' + (k % 60) + 's' : k + 's'}`, act: () => toast(`Next train in about ${k} s. Wait on the platform.`, 'clock'), ready: false } }
  const f = Tr.fare(S().train.rides, count('coin'))
  return { icon: 'coin', verb: 'Board the train to', name: `${STOP_NAME[to]} (${f.cost ? '1 coin' : 'first ride free'})`, act: () => board(id), ready: true }
}
export function board(id) {
  if(service)return id===stopIds[service.station] && service.board()
  if (RIDE.riding || TS.stop !== id) return false
  const f = Tr.fare(S().train.rides, count('coin'))
  if (!f.ok) { toast('A ride costs 1 coin. Errands on the village board pay in coins.', 'coin', 3400); return false }
  if (f.cost) take('coin', f.cost)
  S().train.rides++; Object.assign(RIDE, { riding: true, from: id, to: TRAIN_STOPS.find(s => s.id !== id).id, progress: 0, cost: f.cost })
  G.ui.lock = 'ride'; const P = window.__player; if (P) P.target = null
  RIDE.pin = pinRide; toast(f.cost ? 'All aboard! (1 coin)' : 'All aboard! Your first ride is on the house.', 'coin', 3000); emit(); return true
}
const _f = new THREE.Vector3(), _u = new THREE.Vector3()
// runs from WorldC's frame callback, after her own (Traveller) pose for the frame
export function pinRide(obj) {
  const P = window.__player, car = TRAIN.cars && TRAIN.cars[RIDE.car]; if (!P || !car) return
  _u.copy(car.position).normalize(); P.n.copy(_u); P.h = 0; P.target = null
  _f.set(0, 0, 1).applyQuaternion(car.quaternion); P.fwd.copy(_f); P.face && P.face.copy(_f)
  obj.position.copy(car.position).addScaledVector(_u, RIDE.seat).addScaledVector(_f, RIDE.seatZ); obj.quaternion.copy(car.quaternion)
  RIDE.progress = TS.stop ? (TS.stop === RIDE.to ? 1 : 0) : TS.progress
  if (TS.stop === RIDE.to) alight()
}
// at = the stop she steps off at (default the destination; the overlay's Alight button uses the stop the train is dwelling at)
export function alight(at = RIDE.to) {
  if(service)return at===TS.stop && service.exit()
  if (!RIDE.riding || !at) return; const P = window.__player; RIDE.pin = null; G.ui.lock = null
  if (P) { P.n.copy(platformN(at)); P.h = 0; P.target = null }
  toast(`${STOP_NAME[at]}. Mind the step!`, 'leaf', 3000); Object.assign(RIDE, { riding: false, from: null, to: null, progress: 0, cost: 0 }); emit()
}

// ---------- fishing ----------
import {activity,donationSound} from '../collections/activity.js'
import {acceptOriginal,offers,eligible} from './museumDesk.js'
import {SUMMER_ONLY} from './seasonMode.js'
export const ctxNow = () => ({ summerArchive:SUMMER_ONLY, afterRain:W.afterRain(rotA()), season: T.season || W.seasonOf(S().day), period: periodAt(rotA()), kind: T.kind || 'clear', lucky: SB.Bf.has(S().buffs, 'lucky', SB.now()) })
// spot ids are `${item}-${zone}-${k}`
export const rollFor = (spotId) => { const c = ctxNow(), where = F.habitatOf(String(spotId || '').split('-')[1]); return { ...F.rollFish(where, c), where, period: c.period, weather: c.kind } }
export const chaserFor=(roll,always)=>{const big=F.rollChaser(roll.where,roll,ctxNow(),Math.random,always);return big&&{...roll,...big}}
export function onCatch(r) {
  const s = S(), res = F.keepCatch(s,r,add)
  if(!res)return null
  G.fieldBook?.catchFish(r.fishId,r.where,r.period,r.fishId+'-'+s.fish[r.fishId].count)
  const tag = res.isNew ? ' — new in your guide!' : res.isRecord ? ' — a new record!' : ''
  if (window.__scCatch) {
    const choose=F.landingChoice(s,r.fishId)
    window.__scCatch({...r,...res,donatable:eligible(s,r.fishId),given:s.museum.donated[r.fishId]!=null,
      // The photo leaves the choice open: she can still keep it or let it go.
      photo(){
        if(S()!==s||!r.snapshot)return false
        if(!keepCatchPhoto(r.snapshot)){toast('No room for the photo in your album.',r.fishId);return false}
        if(r.fishId==='koi')G.fieldBook?.study('koi')
        emit()
        return true
      },
      settle(action){
        if(S()!==s||!choose(action,donate))return false
        if(action==='release'){
          activity('water',s.settings?.quietFishing ? .25 : .8,'Fish splashes away')
          if(['lake_lord','pufferfish'].includes(r.fishId))G.fieldBook?.study(r.fishId)
          toast(fishName(r.fishId)+' swam away. Your record stays in the guide.',r.fishId)
        }
        emit()
        return true
      }})
  }
  else setTimeout(() => toast(`${fishName(r.fishId)}, ${r.size} cm${tag}`, r.fishId, 3600), 900)
  emit(); return res
}

// ---------- journal + museum + dig ----------
const g0 = G.onGather
G.onGather = (item) => { g0 && g0(item); if(['firefly','river_stone'].includes(item))G.fieldBook?.study(item); if (C.note(S().journal, item, S().day)) toast(`${nm(item)} — added to your guide.`, item); tut('gather') }
export const journal = (tab) => tab === 'photos' ? S().photos.list.map(p => ({ ...p, src: photoStore()[p.id] })) : C.entries(tab, S())
export const donatable = () => offers(S())
// quiet: the museum panel says thank you itself
export function donate(id,displayName,quiet) {
  if (!acceptOriginal(S(),id)) return false
  G.fieldBook?.donation(id)
  SB.Fr.addHearts(S().friends, C.HOSHINO, 0.5, S().day) // Journal: meeting + heart milestones on that day
  const cases = C.caseCount(S()), full = cases.n === cases.of && S().museum.full == null
  if (full) S().museum.full = S().day
  const line = full ? C.HALL_LINE : null
  if(!quiet)donationSound(1)
  if (!quiet) toast(line ? `Professor Hoshino: "${line}"` : `Professor Hoshino: "Splendid! ${displayName||nm(id)} is now in the collection."`, id, 4200)
  emit(); return line || true
}
export function digAt(spot) {
  needRelicIcons()
  const f = C.dig(S().dig, spot, S().day); if (!f) { toast('Already dug here today.', 'leaf'); return null }
  G.onActivity && G.onActivity('dig')
  add(f, 1, true); G.fieldHarvest?.('dig'); C.note(S().journal, f, S().day); emit(); return f
}

// ---------- photo mode ----------
// Codor: free camera, HUD hidden, capture + album. Studio (lazy, loaded on open): PhotoMode UI, filters (applyLiveFilter /
// gradeCanvas / photoThumb), her poses (holdHerPose) and the pets' poses (applyPetPose, PAIR_POSES in her local frame).
export const PH = { on: false, yaw: 0, pitch: 0.35, dist: 2.4, lift: 0.3, pending: null, n: 0, v: null, mods: null, unfilter: null, last: null }
const _t = new THREE.Vector3(), _s = new THREE.Vector3(), _o = new THREE.Vector3()
function photoCam(camera) {
  const P = window.__player; if (!P) return false
  if (CAM.yaw) { PH.yaw += CAM.yaw; CAM.yaw = 0 }
  PH.pitch = Math.min(1.35, Math.max(-0.15, PH.pitch)); PH.dist = Math.min(6, Math.max(0.6, PH.dist))
  _t.copy(P.wPos).addScaledVector(P.wUp, PH.lift)
  _s.crossVectors(P.wUp, P.wFwd).normalize()
  _o.copy(P.wFwd).multiplyScalar(-Math.cos(PH.yaw)).addScaledVector(_s, Math.sin(PH.yaw)).multiplyScalar(Math.cos(PH.pitch)).addScaledVector(P.wUp, Math.sin(PH.pitch))
  camera.position.copy(_t).addScaledVector(_o, PH.dist)
  if (camera.position.length() < R + 0.25) camera.position.setLength(R + 0.25) // never under the ground
  camera.up.copy(P.wUp); camera.lookAt(_t); return true
}
// orbit keys (PhotoMode owns Space/Enter shutter, 1-7 filters, G grid, F frame, H hide, Esc/P close)
const keyPH = (e) => {
  if (!PH.on) return; const k = e.code, a = 0.12
  if (k === 'ArrowLeft' || k === 'KeyA') PH.yaw -= a; else if (k === 'ArrowRight' || k === 'KeyD') PH.yaw += a
  else if (k === 'ArrowUp' || k === 'KeyW') PH.pitch += a * 0.6; else if (k === 'ArrowDown' || k === 'KeyS') PH.pitch -= a * 0.6
  else if (k === 'KeyQ') PH.dist *= 0.9; else if (k === 'KeyE') PH.dist *= 1.1; else if (k === 'KeyR') PH.lift = Math.min(1.2, PH.lift + 0.08); else if (k === 'KeyT') PH.lift = Math.max(0.05, PH.lift - 0.08)
  else return
  e.stopPropagation()
}
const wheelPH = (e) => { if (PH.on) PH.dist *= e.deltaY > 0 ? 1.08 : 0.93 }
const loadPhotoMods = () => PH.mods || (PH.mods = Promise.all([import('../ui/photo/filters.js'), import('../art/poses/herPoses.js'), import('../art/poses/petPoses.js'), import('../pets/Quadruped.jsx')]).then(([f, h, p, q]) => (PH.mods = { f, h, p, POSE0: q.POSE0 })))
const _r = new THREE.Vector3(), _fw = new THREE.Vector3()
// pets: freeze their brains (DOG.photo / CAT.photo, read by Dog.jsx / Cat.jsx) and hold a pose, placed by the pair offsets
function applyPets(v) {
  const M = PH.mods; if (!M || !M.p) return
  const pair = v.pair && M.p.PAIR_POSES[v.pair], dog = window.__dog, cat = window.__cat, P = window.__player
  const want = (pet) => pair ? pair[pet] : v.petPose && v.petPose[pet] ? { pose: v.petPose[pet] } : null
  const set = (obj, pet) => { if (!obj) return; const w = want(pet); if (!w) { obj.photo = null; return }
    obj.photo = (st, D) => { M.p.applyPetPose(st, pet, w.pose, M.POSE0)
      if (w.at && P && D && D.n) { // her local frame: x right, z toward the camera (her front); yaw 0 = facing the camera like her
        const F = P.face && P.face.lengthSq() > 0.01 ? P.face : P.fwd; _fw.copy(F).addScaledVector(P.n, -F.dot(P.n)).normalize(); _r.crossVectors(_fw, P.n).normalize()
        D.n.copy(P.n).addScaledVector(_r, w.at[0] / R).addScaledVector(_fw, w.at[1] / R).normalize()
        D.f.copy(_fw).applyAxisAngle(D.n, w.yaw || 0).addScaledVector(D.n, -D.f.dot(D.n)).normalize() } } }
  // outdoors Pip is placed + posed; Mochi lives indoors (pose only, he keeps his spot); indoor Pip keeps his own brain
  if (HOME.inside) { if (dog) dog.photo = null; set(cat, 'mochi') } else { if (cat) cat.photo = null; set(dog, 'pip') }
}
export function setPhoto(v) {
  const M = PH.mods; PH.v = v
  if (M && M.f) { PH.unfilter && PH.unfilter(); const cv = document.querySelector('canvas'); PH.unfilter = cv ? M.f.applyLiveFilter(cv, v.filter) : null }
  if (M && M.h) { const pair = v.pair && M.p.PAIR_POSES[v.pair]; M.h.holdHerPose(pair ? pair.her : v.pose) }
  applyPets(v); emit()
}
export function photo(on = !PH.on) {
  if (on === PH.on) return; if (on && HOME.alt) return; if (on && (G.ui.panel || G.ui.fish || G.ui.lock || performance.now() - (PH.closed || -1e9) < 350)) return // the P that closed it doesn't reopen it
  PH.on = on; document.documentElement.classList.toggle('tp-photo', on)
  if (on) { PH.yaw = 0.5; PH.pitch = 0.35; PH.dist = 2.4 * (CAM.zoom ? zoomRef(CAM.zoom) : 1); G.ui.lock = 'photo'; PH.prevCam = HOME.camera; HOME.camera = (c, g, dt) => photoCam(c) || PH.prevCam(c, g, dt); addEventListener('keydown', keyPH, true); addEventListener('wheel', wheelPH, { passive: true })
    Promise.resolve(loadPhotoMods()).then(() => { if (PH.on) setPhoto(PH.v || PH.mods.f && { filter: 'none', pose: 'stand', petPose: { pip: null, mochi: null }, pair: null, frame: false, grid: false, hideUI: false }) }) }
  else { cancelCapture(PH); G.ui.lock = null; PH.closed = performance.now(); if (PH.prevCam) { HOME.camera = PH.prevCam; PH.prevCam = null }; removeEventListener('keydown', keyPH, true); removeEventListener('wheel', wheelPH)
    PH.unfilter && PH.unfilter(); PH.unfilter = null; const M = PH.mods; if (M && M.h) M.h.releaseHerPose(); if (window.__dog) window.__dog.photo = null; if (window.__cat) window.__cat.photo = null }
  emit()
}
// one rendered frame -> 2D canvas, read in the same task as the render (WorldC useFrame after the composer); no preserveDrawingBuffer
export function capture() { return requestCapture(PH) }
let ALBUM = null
const photoStore = () => { if (!ALBUM) { try { ALBUM = JSON.parse(localStorage.getItem(Ph.KEY) || '{}') || {} } catch (e) { ALBUM = {} } Ph.reconcile(S().photos.list, ALBUM) } return ALBUM }
const saveAlbum = () => { try { localStorage.setItem(Ph.KEY, JSON.stringify(ALBUM)); return true } catch (e) { return false } }
// Journal (Memories): take a photo out of the album; pick the one shown first
export function removePhoto(id) { photoStore(); if (Ph.removePhoto(S().photos.list, ALBUM, id)) { saveAlbum(); emit() } }
// Keep a thumbnail only while the catch card is open. Nothing enters the
// album unless the player explicitly presses Photo.
function previewCatch(cast,source,camera){
  const P=window.__player,W=source.width,H=source.height
  // A square round her and the fish on the line, so the catch fills the picture whatever the view.
  const px=p=>[(p.project(camera).x+1)/2*W,(1-p.y)/2*H]
  const feet=px(_u.copy(P.wPos)),head=px(_u.copy(P.wPos).addScaledVector(P.wUp,.42)),hook=cast.floatAt?px(_u.copy(cast.floatAt)):head
  const tall=Math.hypot(head[0]-feet[0],head[1]-feet[1]),side=Math.min(W,H,Math.max(1.75*tall,Math.abs(hook[0]-head[0])+1.3*tall))
  const at=(a,b,max)=>Math.max(0,Math.min(max-side,(a+b-side)/2)),x=at(hook[0],head[0],W),y=at(Math.min(hook[1],head[1]),feet[1],H)
  const cv=document.createElement('canvas')
  try{
    ;[cv.width,cv.height]=Ph.thumbSize(side,side)
    cv.getContext('2d').drawImage(source,x,y,side,side,0,0,cv.width,cv.height)
    cast.snapshot={url:cv.toDataURL('image/jpeg',Ph.THUMB_Q),w:cv.width,h:cv.height}
  }catch{cast.snapshot=null}finally{releaseCanvas(cv)}
}
function keepCatchPhoto(snapshot){
  const list=S().photos.list,store=photoStore()
  const meta={id:'ph'+Date.now().toString(36),day:S().day,filter:'none',w:snapshot.w,h:snapshot.h}
  if(!Ph.addPhoto(list,store,meta,snapshot.url))return false
  if(!saveAlbum()){Ph.removePhoto(list,store,meta.id);return false}
  return true
}
export async function shutter({ download = true } = {}) {
  const session = PH.closed
  const M = await loadPhotoMods()
  if (!PH.on || PH.closed !== session) return null
  const v = PH.v || { filter: 'none' }, raw = await capture()
  if (!raw) return null
  const caption = `Day ${S().day + 1} · ${T.season || 'spring'}`
  let cv
  try {
    cv = M.f.gradeCanvas(raw, v.filter, { frame: !!v.frame, caption })
  } finally {
    releaseCanvas(raw)
  }
  try {
    const url = M.f.photoThumb(cv, Ph.THUMB_W, Ph.THUMB_Q)
    const meta = { id: 'ph' + Date.now().toString(36), day: S().day, filter: v.filter, w: cv.width, h: cv.height }
    photoStore()
    // a full album refuses the photo (still downloaded below); nothing older is dropped on its own
    let kept = Ph.addPhoto(S().photos.list, ALBUM, meta, url)
    if (!kept) toast(`Your album is full (${Ph.MAX} photos). Remove one in the journal to keep new ones.`, 'camera', 4200)
    else if (!saveAlbum()) { Ph.removePhoto(S().photos.list, ALBUM, meta.id); kept = false; toast('No room left to keep the photo in your journal.', 'camera') }
    PH.n++; PH.last = { url, caption: kept ? 'Saved to your journal' : 'Not kept: the album is full' }
    if (download) downloadPhoto(cv, Ph.fileName(meta.day, PH.n))
    emit()
    return { meta, thumbBytes: url.length, w: cv.width, h: cv.height }
  } finally {
    releaseCanvas(cv)
  }
}

// ---------- tutorial ----------
export const TUT = { open: false }
function tut(id) { if (Tu.mark(S().tutorial, id)) { emit(); if (Tu.allDone(S().tutorial) && TUT.open) setTimeout(() => toast('That\'s everything! The planet is yours.', 'leaf', 3200), 600) } }
export const tutorialSteps = () => Tu.steps(S().tutorial)
export const tutorialVisible = () => Tu.visible(S().tutorial, S().day, TUT.reopened)
export function tutorial(open) { if (open) { TUT.reopened = true; S().tutorial.open = true } else { TUT.reopened = false; S().tutorial.dismissed = true } emit() }
export function tutorialFold(open) { S().tutorial.open = !!open; emit() }
let n0 = null, c0 = S().crafted
function tickTutorial() {
  const P = window.__player, t = S().tutorial
  if (P && !t.done.move) { if (!n0) n0 = P.n.clone(); else if (n0.distanceTo(P.n) > 0.04) tut('move') }
  if (!t.done.craft && S().crafted > c0) tut('craft')
  if (!t.done.talk && TALK.open) tut('talk')
  if (!t.done.garden && S().garden.plots.some(p => p.cropId)) tut('garden')
}
const lookOnce = () => tut('look')
addEventListener('wheel', lookOnce, { passive: true, once: true })
addEventListener('pointermove', (e) => { if (e.buttons && !S().tutorial.done.look && Math.abs(e.movementX) + Math.abs(e.movementY) > 6) lookOnce() }, { passive: true })
DAY_HOOKS.push(() => tut('sleep'))

// ---------- boot ----------
setInterval(tickWeather, 100); setInterval(tickTutorial, 500)
export const SC = { previewCatch,service, stations:liveRail?stations:TRAIN_STOPS, itemName: nm, toff: 0, t: () => wind.time.value, W, F, Tr, C, Tu, Ph, SCH, TS, RIDE, PH, TUT, ctxNow, rollFor, onCatch, journal, removePhoto, donatable, donate, digAt, stationPrompt, board, alight, platformN, photo, setPhoto, capture, shutter, tutorial, tutorialFold, tutorialSteps, tutorialVisible, height }
window.__sc = SC
emit()
// a save that already holds one of the new relics gets their icons straight away
if (Object.keys(G.s.inv || {}).some(k => k.startsWith('relic_') && G.s.inv[k] > 0)) needRelicIcons()

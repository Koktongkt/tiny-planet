import { GESTURE_DUR, gestureOf } from '../game/actItems.js'

// Normalised grip point in the existing authored pose, then the hand(s) supporting the find.
const grips = {
  pluck: [.37,'R'], sniff: [.30,'R'], bush: [.32,'R'], pull: [.37,'both'],
  heavy: [.40,'both'], scoop: [.42,'both'], chip: [.65,'L'],
  catch: [.35,'both'], wool: [.52,'R'], shake: [.30,'both'], chop: [.24,'R'], castle: [.73,'R']
}
export function planPickup(item, overrides) {
  const gesture = gestureOf(item, overrides)
  const [contact,hand] = grips[gesture]
  return {item, gesture, hand, duration: GESTURE_DUR[gesture], contact,
    carry: contact + .12, stow: Math.max(.71, contact + .14), deposit: .94}
}
const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t*t*(3-2*t)
// Pure, reversible preview. Never advance inventory by scrubbing a pose.
export function samplePickup(plan, elapsed, out = {}) {
  const {duration, contact, carry, stow, deposit} = plan
  const t = Math.max(0, Math.min(1,elapsed/duration))
  out.t = t
  out.phase = t < contact ? 'reach' : t < carry ? 'lift' : t < stow ? 'hold' : t < deposit ? 'stow' : 'recover'
  out.reach = smooth(t/contact) * (1-smooth((t-contact)/(carry-contact)))
  out.store = smooth((t-stow)/(deposit-stow))
  out.release = smooth((t-deposit)/(1-deposit))
  return out
}

// One owner per attempt. Missing or interrupted contact cannot manufacture an item.
export function pickupAttempt(plan, onGrip, onDeposit) {
  let held = false, closed = false
  return {
    step(frame, touching, atBag) {
      if (closed) return
      if (!held && frame.t >= plan.contact && frame.t < plan.carry && touching) {
        held = true
        onGrip(plan.item)
      }
      if (closed) return
      if (frame.t >= plan.deposit && held && atBag) {
        closed = true
        onDeposit(plan.item)
      } else if (frame.t >= 1 || (!held && frame.t >= plan.carry)) closed = true
    },
    cancel() { closed = true }
  }
}

// The slower timing approved in the pickup studio, shared by field and studio.
export function satchelPlan(pose) {
  const base = planPickup(pose)
  return {...base, duration:base.duration*1.42, carry:Math.min(base.contact+.23,.755),
    stow:Math.max(.645,base.contact+.125)}
}

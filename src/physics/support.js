// Local rig units, +Z forward, +Y along the planet's outward normal.
// The caller supplies relative heights with the character centre as zero.
export function planeSupport(grade = 0) {
  return { height: z => grade*z, pitch: () => -Math.atan(grade) }
}
export function requiredDrop(leg, foot, weight) {
  const z = foot.z * weight
  return leg - Math.sqrt(Math.max(0,leg*leg-z*z)) - foot.y*weight
}

// Convert a walkable surface in world units to rig-local sole and cane samples.
// Forward and lateral offsets are independent for cross-slopes.
export function terrainSupport(surface,scale,stance){
  return {
    distance:0,
    height(z,x=0){
      const d=this.distance
      return (surface(d+z*scale.z,x*scale.x)-surface(d,0))/scale.y
    },
    pitch(z,x=0){
      return -Math.atan2(this.height(z+.026,x)-this.height(z-.026,x),.052)
    },
    roll(z,x){
      return Math.atan2(this.height(z,x+.016)-this.height(z,x-.016),.032)
    },
    stance,scale,
  }
}

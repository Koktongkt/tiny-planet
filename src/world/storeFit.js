// Measure from the standing plane to the top of the approved hair in the shared rig.
export const MASARU_HEIGHT=.56
export const KEEPER_SCALE=MASARU_HEIGHT/.60027945
export const STORE_SCALE=.76
export const STORE_STAFF_Z=.209
export const STORE_BACK=.282
export const STORE_FRONT=.468
export const WORK_HEIGHT=.199
export const STORE_FLOOR=.095526315789
export const storeFloor=()=>STORE_FLOOR
// The studio uses actor-local coordinates. In the square the building and
// actor have independent scales, with the same physical work surface.
export const storeFit=homeScale=>homeScale*STORE_SCALE*STORE_SCALE/KEEPER_SCALE
export const storeTop=homeScale=>STORE_FLOOR+WORK_HEIGHT/storeFit(homeScale)

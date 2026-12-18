// Only the hulls and skerries receive this local bounce. Never recolour
// the shared toon material or the outline, lamp and cabin meshes.
export function coastalTint(group){
 const body=group.children[0]
 const material=body.material=body.material.clone()
 return ({dusk,night,rain})=>{
   const warmth=dusk*(1-night)*(1-.85*(rain||0))
   material.color.setRGB(1+.21*warmth,1+.045*warmth,1-.12*warmth)
 }
}

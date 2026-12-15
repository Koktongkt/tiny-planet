export function researchGesture(study,index){
  return sequences[study]?.[index%sequences[study].length]
}
const sequences={
  excavation:['peer','notebook','glasses','chin'],
  inscription:['chin','peer','notebook','behind'],
  ring:['behind','glasses','chin','notebook'],
  ammonite:['notebook','chin','behind','glasses'],
}

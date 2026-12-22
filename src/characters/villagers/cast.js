// Handoffs and work timing remain with the routines. These cues are safe
// moments for a glance, and a head-only follow-through on named tasks.
function profile(strength,spring,glance,beats,task,description){
  const [span,yaw,pitch,tilt,nod,start=.5,lean=tilt*.32]=glance
  return {strength,spring,idle:{start,span,yaw,pitch,tilt,nod,lean},
    beats:beats.split(' '),task:task ? task.split(' ') : [],description}
}
export const cast={
  Ren:profile(.75,[13,.62,.64,.35],[2.3,-.12,.26,.05,0,.6,.034],'look','','Checks his basket'),
  Mina:profile(.75,[12,.58,.67,.83],[2.7,.38,-.11,-.07,.02],'look stretch','','Scans the horizon'),
  Sota:profile(1,[16,.46,.96,.61],[1.6,-.43,-.16,.14,.1],'look stretch','','Quick curious double take'),
  Jiro:profile(.5,[8,.81,.4,.38],[3.7,.19,.16,-.05,.06],'look fish','fish','Follows the fishing line'),
  Shizuka:profile(.75,[9,.56,.62,.95],[2.8,-.3,.02,-.07,.17,2.1,.028],'teaIdle','teaPour','Acknowledges her guest'),
  Ume:profile(.75,[8,.84,.31,.27],[4.1,.19,.055,.04,.16,1.05,.023],'look','stretch','Slow cane-supported nod'),
  Aiko:profile(.75,[12,.61,.64,.9],[2.9,-.36,.07,.08,.06],'look','','Watchful turn toward the quay'),
  Kenta:profile(1,[16,.45,.96,.72],[1.75,.39,-.18,-.14,.11],'look play','play','Bobs toward the water'),
  Natsu:profile(.75,[13,.64,.63,.67],[2.1,.37,.14,.055,.03],'look','','Checks on her brother'),
  Momo:profile(1,[16,.38,1.05,.6],[1.6,.54,-.24,.18,.07,1.2,.105],'look play','play','Looks up before playing'),
  Koharu:profile(1,[15,.46,.85,.78],[2,-.33,-.2,.12,.07],"look","","Follows a bee"),
  Mitsuki:profile(.75,[11,.61,.55,.54],[3,.32,.18,-.055,.08],"look","","Checks the hive"),
  Yui:profile(1,[15,.45,.89,.77],[2,-.31,.23,.12,.08],'look','yuiRipple','Studies the ripples'),
  Hana:profile(.75,[12,.65,.65,.73],[2.5,.21,.24,-.09,.12],'look','','Checks the basket contents'),
  Oharu:profile(.75,[10,.72,.52,.83],[3.2,-.24,.08,.07,.09],'look sell','sell','Small reassuring nod'),
  Gonta:profile(.75,[10,.65,.72,.43],[3.1,.34,.14,-.035,.04],'look fish','fish','Checks the float'),
  Masaru:profile(.86,[11,.68,.60,.55],[3.2,.42,.04,-.06,.12],'look','ledger pencil','Checks the shopfront'),
  Mio:profile(1,[14,.49,.79,.84],[2.6,-.31,.06,-.09,.07],'look','','Watches the market aisle'),
  Nagi:profile(.75,[11,.67,.52,.46],[3.6,.34,-.08,.04,.03],'look','','Looks out at the boats'),
  Tetsuo:profile(.75,[11,.50,.75,.55],[3.4,.43,-.08,.025,.04,1.7,.06],'look','hoe','Surveys the field'),
  Sachi:profile(1,[14,.43,.8,1],[2.8,-.38,.13,-.11,.09,.45,.048],'look','plant','Glances down the row'),
  Genji:profile(.75,[10,.69,.69,.41],[3.1,-.27,.12,.035,.12],'look breeze count','scoop draw dust','Measures before lifting'),
  Suzu:profile(1,[15,.49,.86,.92],[1.9,.38,-.13,.13,.07],'look breeze count','stamp sprinkle fill','Tilts into the breeze'),
  Kiko:profile(.75,[13,.58,.75,.73],[2.4,-.26,.16,.09,.1],'look sell','knead','Inspects her baking'),
  Daikichi:profile(.75,[11,.59,.83,.43],[2.1,.31,.09,-.08,.16],'look tout','cook toss','Checks the counter'),
  Tanabe:profile(.75,[14,.57,.74,.46],[1.95,-.35,.06,-.045,.13],'look stretch','','Brisk route check'),
  Hoshino:profile(.5,[9,.78,.45,.57],[3.6,.24,.19,.08,.045],'look stretch','read','Pauses over a page'),
  Fuku:profile(.5,[9,.8,.38,.47],[3.5,-.22,.14,-.065,.135],'look sell','sell','Checks the seedlings'),
  Ishi:profile(.5,[7,.87,.3,.34],[4,.28,-.11,.04,.08],'look stretch','remember','Takes in the view'),
}

// Nonverbal character sounds. Each entry follows the dialogue key, not a translated display name.
// Fundamental (Hz), vocal tract scale, pulse length, air, grain, inflection, signature vowels.
function voice(hz,size,pace,air,grain,lift,vowels) {
  return {hz,size,pace,air,grain,lift,vowels}
}
export const voices = {
  baker: voice(248,1.13,.87,.15,.04,.25,'mao'),
  cook: voice(136,.91,.95,.08,.22,.36,'oao'),
  masaru: voice(153,.96,1.02,.08,.08,.13,'mum'),
  'yukata lady': voice(218,1.05,1.23,.29,.02,.13,'ume'),
  postman: voice(173,1.03,.79,.06,.08,.19,'emo'),
  grandma: voice(195,1.04,1.26,.24,.19,.18,'mom'),
  grandpa: voice(102,.87,1.28,.21,.34,.12,'umu'),
  scholar: voice(127,.96,1.16,.11,.12,.23,'mme'),
  angler: voice(114,.93,1.31,.16,.09,.09,'uom'),
  'tall teen': voice(181,1.04,1.1,.31,.05,.16,'mie'),
  'sailor girl': voice(267,1.14,1.14,.27,.02,.29,'uio'),
  'cap boy': voice(310,1.26,.72,.10,.13,.38,'eao'),
  'old lady': voice(179,1.11,.94,.15,.26,.24,'emm'),
  mother: voice(206,1.02,.87,.14,.06,.16,'amo'),
  'big sister': voice(238,1.09,1.04,.14,.04,.19,'emu'),
  toddler: voice(382,1.39,.82,.14,.04,.39,'oau'),
  'basket girl': voice(322,1.25,1.02,.24,.02,.24,'ima'),
  fishwife: voice(187,.98,1.1,.10,.15,.2,'oma'),
  fisherman: voice(108,.85,1.03,.13,.38,.16,'amu'),
  mio: voice(259,1.09,.78,.08,.09,.32,'aeo'),
  nagi: voice(144,1,1.21,.17,.05,.11,'muo'),
  'dock boy': voice(286,1.21,.81,.09,.15,.34,'aoi'),
  farmer: voice(122,.88,1.09,.07,.16,.10,'omm'),
  'farm wife': voice(232,1.07,.89,.11,.08,.31,'eam'),
  yui: voice(293,1.23,1.08,.18,.02,.33,'mui'),
  genji: voice(148,.89,1.15,.10,.17,.3,'aoa'),
  'miller girl': voice(343,1.29,.78,.12,.05,.28,'iem'),
  mitsuki: voice(211,1.01,1.18,.2,.04,.16,'mou'),
  koharu: voice(356,1.34,.91,.23,.03,.34,'uim'),
}

// Each beat describes a contour relative to the speaker's own register.
// Start, duration, opening pitch, closing pitch, vowel index, emphasis.
const gestures = {
  hello: [[0,.17,.92,1.08,0,.76],[.196,.29,1.06,1,1,1]],
  chat: [[0,.125,1,.93,2,.8],[.16,.18,.94,1.04,0,.9]],
  curious: [[0,.32,.87,1.19,0,.81]],
  happy: [[0,.15,1.08,1.24,1,.9],[.163,.215,1.17,1.03,2,.86]],
  laugh: [[0,.12,1.16,.99,1,1],[.159,.112,1.11,.94,1,.82],[.313,.143,1.04,.91,2,.58]],
  surprise: [[0,.22,.94,1.32,1,.92]],
  sad: [[0,.41,.97,.73,2,.73]],
  bye: [[0,.155,1,1.1,1,.74],[.181,.272,1.06,.8,0,.8]],
}
export const emotions = Object.keys(gestures)
export const sampleRate = 24000
// Greetings are the most frequent cue. Give each group a distinctive cadence.
const greetings = {
  bustle: [[0,.093,1,1.1,0,.65],[.109,.137,1.04,1.19,1,.91],[.268,.17,1.09,.96,2,.76]],
  float: [[0,.39,.88,1.1,0,.81],[.402,.125,1.08,1,1,.45]],
  nod: [[0,.31,1.06,.85,0,.87]],
  hop: [[0,.13,.91,1.17,0,.9],[.202,.107,1.14,1.26,2,.88],[.355,.143,1.15,1,1,.74]],
  pause: [[0,.14,.94,.88,0,.56],[.26,.25,.9,1.09,1,.91]],
  chuckle: [[0,.18,.9,1.11,0,.9],[.215,.132,1.12,.96,1,.97],[.395,.11,1,.87,1,.62]],
}
const signature = {
  baker:'bustle',cook:'chuckle',masaru:'pause','yukata lady':'float',postman:'bustle',
  grandma:'float',grandpa:'nod',scholar:'pause',angler:'nod','tall teen':'pause',
  'sailor girl':'float','cap boy':'hop','old lady':'bustle',mother:'bustle',
  toddler:'hop','basket girl':'float',fisherman:'nod',mio:'bustle',nagi:'pause',
  'dock boy':'chuckle',farmer:'nod','farm wife':'bustle',yui:'pause',genji:'chuckle',
  'miller girl':'hop',mitsuki:'float',koharu:'hop',
}
const tract = {m:[270,1040,2150],u:[355,885,2190],o:[489,930,2450],a:[724,1290,2520],e:[515,1780,2490],i:[310,2180,2820]}
const tau = Math.PI*2
// A glottal pulse with two resonances per open vowel plus a quieter upper formant.
// Recompute harmonics once per 32 samples and keep phase continuous through each glide.
export function renderVoice(key, feeling, take = 0) {
  const v = voices[key], beats = feeling === 'hello' ? greetings[signature[key]] || gestures.hello : gestures[feeling]
  if (!v || !beats) return null
  const sr = sampleRate, last = beats.at(-1)
  const x = new Float32Array(Math.ceil((last[0]+last[1])*v.pace*sr)+1)
  const weights = new Float32Array(25)
  let seed = v.hz*71 + take, peak = .001
  for (const [start,len,lo,hi,index,accent] of beats) {
    const vowel = v.vowels[index], [a,b,c] = tract[vowel], hum = vowel==='m'
    const at = Math.round(start*v.pace*sr), n = Math.round(len*v.pace*sr)
    const low = Math.max(0,Math.min(1,(190-v.hz)/85))
    const breath = v.air + low*.11 + (feeling==='laugh' ? .31 : feeling==='sad' ? .18 : 0)
    let phase = 0, delta = 0, air = 0
    for (let i=0;i<n;i++) {
      const t=i/sr, u=i/n
      if (!(i%32)) {
        const arch=Math.sin(Math.PI*u)
        const bend = feeling==='sad' ? -.035 : feeling==='curious' ? -.09 : v.lift*(take%2 ? .42 : .73)
        const pitch=(v.hz+low*19)*(lo+(hi-lo)*u+bend*arch)*(1+.022*((take%3)-1)+.014*Math.sin(tau*5.3*t)+v.grain*.028*Math.sin(tau*33*t))
        delta=tau*pitch/sr
        const open=v.size*(.84+.17*arch+.06*u)
        for(let h=1;h<weights.length;h++) {
          const f=h*pitch
          const resonance=(freq,width)=>1/(1+((f-freq*open)/width)**2)
          weights[h]=f>10000?0:((h===1?.62+low*.42:0)+1.35*resonance(a,110)+(hum?.13:.68)*resonance(b,145)+(hum?.04:.29)*resonance(c,210))/(Math.sqrt(h)*(1+low*.18*(h-1)))
        }
      }
      phase+=delta
      const s=Math.sin(phase), twice=2*Math.cos(phase)
      let prev=0, curr=s, value=0
      for(let h=1;h<weights.length;h++) {
        value+=weights[h]*curr
        const next=twice*curr-prev
        prev=curr
        curr=next
      }
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      air=.78*air+.22*(seed/2147483648-1)
      const onset = Math.min(1,t/(.012+v.air*.075)), tail = Math.min(1,(n-i)/sr/.065)
      const env = onset*tail*(1-.42*u)*accent*(.72+.28*Math.sin(Math.PI*u))
      const y=env*(value*(1+.29*v.grain*Math.sin(.5*phase)+breath*air)+air*breath*(.52+1.6*(1-onset)))
      x[at+i]=y
      peak=Math.max(peak,Math.abs(y))
    }
  }
  const gain = (feeling==='sad'?.19:feeling==='chat'?.22:.28)/peak
  for(let i=0;i<x.length;i++) x[i]*=gain
  return x
}

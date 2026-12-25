// <SettingsPanel value={{volume,music,muted,textScale}} onChange onClose /> (Stage B contract) — presentational only.
// onChange(next) receives only the changed field, so rapid edits cannot overwrite other settings. Volumes are 0..1, textScale ~0.9..1.3.
// Optional keys are drawn only when present in `value`: sfx, ambience (0..1 sliders), minimap, reduceMotion (toggles).
// Stage C (art-c): optional onTutorial() draws a "Read Grandma's note again" row (reopens <TutorialNote>).
import React, { useEffect } from 'react'
import { IconDefs } from '../../game/icons.jsx'
import { Card } from '../pocket/Card.jsx'
import './settings.css'
const handFishing = new URLSearchParams(globalThis.location?.search).get('fishing') === 'hands' // the fishing try-out
const SIZES = [[0.9, 'Small'], [1, 'Normal'], [1.15, 'Large'], [1.3, 'Huge']]
function Ico({ k }) { // tiny hand-inked glyphs
  const p = { fill: 'none', stroke: '#4a3a35', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round' }
  return <svg className="tps-ico" viewBox="0 0 32 32" aria-hidden>{{
    volume: <><path d="M5 12 H10 L17 6 V26 L10 20 H5Z" {...p} fill="#f4ead2" /><path d="M21 11 Q25 16 21 21 M24 7 Q31 16 24 25" {...p} /></>,
    music: <><path d="M12 24 V7 L26 4 V21" {...p} /><ellipse cx="9" cy="24" rx="4" ry="3" {...p} fill="#d9a85a" /><ellipse cx="23" cy="21" rx="4" ry="3" {...p} fill="#d9a85a" /></>,
    sfx: <><path d="M16 4 L19 12 L28 12 L21 18 L24 27 L16 21 L8 27 L11 18 L4 12 L13 12Z" {...p} fill="#fff1c9" /></>,
    ambience: <><path d="M6 22 Q10 12 16 20 Q20 8 26 18" {...p} /><path d="M4 26 H28" {...p} /><circle cx="24" cy="8" r="3" {...p} fill="#fbe6b0" /></>,
    muted: <><path d="M5 12 H10 L17 6 V26 L10 20 H5Z" {...p} fill="#f4ead2" /><path d="M21 12 L28 20 M28 12 L21 20" {...p} stroke="#c0503f" /></>,
    text: <><text x="4" y="25" fontFamily="Fredoka,sans-serif" fontWeight="600" fontSize="22" fill="#4a3a35">A</text><text x="17" y="25" fontFamily="Fredoka,sans-serif" fontWeight="600" fontSize="14" fill="#4a3a35">a</text></>,
    minimap: <><circle cx="16" cy="16" r="11" {...p} fill="#f1e2bf" /><path d="M8 18 Q14 12 18 17 T25 13" {...p} stroke="#5f8fc4" /><path d="M16 9 L19 16 L16 14 L13 16Z" {...p} fill="#d9655b" strokeWidth="1.6" /></>,
    note: <><path d="M8 5 H22 L26 9 V27 H8Z" {...p} fill="#fbf3e2" /><path d="M12 13 H22 M12 17 H22 M12 21 H18" {...p} strokeWidth="1.6" /><circle cx="15" cy="5" r="2.4" {...p} fill="#d9655b" strokeWidth="1.4" /></>,
    reduceMotion: <><path d="M6 16 Q11 10 16 16 T26 16" {...p} /><circle cx="26" cy="16" r="2.4" fill="#4a3a35" /></>,
    camFollow: <><rect x="5" y="10" width="17" height="12" rx="3" {...p} fill="#f4ead2" /><path d="M22 14 L28 11 V21 L22 18" {...p} fill="#d2e6a4" /><path d="M9 27 Q16 30 23 27" {...p} /></>,
    autoFish: <><path d="M4 16 Q12 7 22 16 Q12 25 4 16Z" {...p} fill="#cfe6ee" /><path d="M22 16 L28 10 V22Z" {...p} fill="#fbe6b0" /><circle cx="10" cy="15" r="1.6" fill="#4a3a35" /></>,
    autoCook: <><path d="M8 14 h16 a8 7 0 0 1 -16 0 z" {...p} fill="#f4ead2" /><ellipse cx="16" cy="14" rx="8" ry="3" {...p} fill="#d2e6a4" /><path d="M22 16 h5" {...p} /></>,
  }[k]}</svg>
}
const LBL = { activityCaptions:'Sound captions', quietFishing:'Quiet fishing', autoFish:'Auto-fish', toggleReel:'Tap to toggle reeling', gentleTiming:'Longer timing windows', volume: 'Volume', music: 'Music', sfx: 'Sounds', ambience: 'Ambience', muted: 'Mute all', textScale: 'Text size', minimap: 'Minimap', reduceMotion: 'Calmer motion', autoCook: 'Auto-cook', camFollow: 'Camera follows her', highMarketView: 'Higher market entrance view' }
function Slider({ k, v, set, dim }) {
  return <label className={'tps-row' + (dim ? ' dim' : '')}><Ico k={k} /><span className="tps-l">{LBL[k]}</span>
    <input type="range" min="0" max="1" step="0.05" value={v} onChange={e => set(k, +e.target.value)} style={{ '--v': v * 100 + '%' }} aria-label={LBL[k]} />
    <span className="tps-pct">{Math.round(v * 100)}</span></label>
}
function Toggle({ k, v, set, icon = k }) {
  return <div className="tps-row"><Ico k={icon} /><span className="tps-l">{LBL[k]}</span>
    <button className="tps-sw" role="switch" aria-checked={!!v} aria-label={LBL[k]} onClick={() => set(k, !v)}><i /></button></div>
}
export function SettingsPanel({ value = {}, onChange, onClose, onTutorial }) {
  useEffect(() => { const k = (e) => { if (e.key === 'Escape') onClose && onClose() }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [onClose])
  const set = (k, v) => onChange && onChange({ [k]: v }), muted = !!value.muted, has = (k) => value[k] !== undefined
  return <Card className="tps" label="Settings" title="Settings" close={onClose} foot={<button className="pk-pill" onClick={onClose}>Done</button>}>
        <IconDefs />
        <h3 className="tps-h">Sound</h3>
        <Slider k="volume" v={value.volume ?? 1} set={set} dim={muted} />
        <Slider k="music" v={value.music ?? 1} set={set} dim={muted} />
        {has('sfx') && <Slider k="sfx" v={value.sfx} set={set} dim={muted} />}
        {has('ambience') && <Slider k="ambience" v={value.ambience} set={set} dim={muted} />}
        <Toggle k="muted" v={muted} set={set} />
        <Toggle k="activityCaptions" icon="sfx" v={!!value.activityCaptions} set={set} />
        <h3 className="tps-h">Cooking &amp; fishing</h3>
        {has('autoCook') && <Toggle k="autoCook" v={!!value.autoCook} set={set} />}
        {handFishing && <Toggle k="autoFish" v={!!value.autoFish} set={set} />}
        <Toggle k="quietFishing" icon="ambience" v={!!value.quietFishing} set={set} />
        {!handFishing && <Toggle k="toggleReel" icon="reduceMotion" v={!!value.toggleReel} set={set} />}
        <Toggle k="gentleTiming" icon="reduceMotion" v={!!value.gentleTiming} set={set} />
        <p className="tps-help">{handFishing && 'With Auto-fish she casts, hooks and lands the fish on her own, so you can just watch. '}Quiet fishing hooks automatically and limits tension. Longer windows give you more time to hook fish and taste dishes.</p>
        <h3 className="tps-h">Reading &amp; view</h3>
        <div className="tps-row seg"><Ico k="text" /><span className="tps-l">{LBL.textScale}</span>
          <div className="tps-seg" role="radiogroup" aria-label="Text size">{SIZES.map(([s, n]) => <button key={s} role="radio" aria-checked={Math.abs((value.textScale ?? 1) - s) < 0.01} className={Math.abs((value.textScale ?? 1) - s) < 0.01 ? 'on' : ''} onClick={() => set('textScale', s)} style={{ fontSize: 15 * s + 'px' }}>{n}</button>)}</div></div>
        <p className="tps-sample" style={{ fontSize: 20 * (value.textScale ?? 1) + 'px' }}>“The wind smells of rain and warm bread.”</p>
        {has('minimap') && <Toggle k="minimap" v={value.minimap} set={set} />}
        <Toggle k="reduceMotion" v={!!value.reduceMotion} set={set} />
        <Toggle k="camFollow" v={value.camFollow !== false} set={set} />{/* on unless switched off: the camera eases round behind her when you leave it alone */}
        <Toggle k="highMarketView" icon="camFollow" v={!!value.highMarketView} set={set} />
        {onTutorial && <div className="tps-row"><Ico k="note" /><span className="tps-l">Grandma's welcome note</span><button className="pc-do" onClick={onTutorial}>Read again</button></div>}
  </Card>
}
export default SettingsPanel

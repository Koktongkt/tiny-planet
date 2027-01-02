// <SettingsPanel value={{volume,music,muted,textScale}} onChange onClose /> (Stage B contract) — presentational only.
// onChange(next) receives only the changed field, so rapid edits cannot overwrite other settings. Volumes are 0..1, textScale ~0.9..1.3.
// Optional keys are drawn only when present in `value`: sfx, ambience (0..1 sliders), minimap, reduceMotion (toggles).
// Stage C (art-c): optional onTutorial() draws a "Read Grandma's note again" row (reopens <TutorialNote>).
import React, { useEffect } from 'react'
import { Icon, IconDefs } from '../../game/icons.jsx'
import { Card } from '../pocket/Card.jsx'
import { GuidanceControl } from '../pocket/GuidanceControl.jsx'
import './settings.css'
const SIZES = [[0.9, 'Small'], [1, 'Normal'], [1.15, 'Large'], [1.3, 'Huge']]
const ART = { mono:'volume',gentle:'feather', animals:"sfx",villagers:"talk",footsteps:"boots",interface:"chime", volume: 'volume', music: 'music', sfx: 'sfx', ambience: 'chime', muted: 'mute', activityCaptions: 'talk', autoCook: 'soup', autoFish: 'minnow',
  quietFishing: 'rod', gentleTiming: 'clock', minimap: 'map', reduceMotion: 'feather', camFollow: 'camera', highMarketView: 'look', note: 'note' }
const Ico = ({ k }) => k === 'textScale' ? <span className="tps-ico tps-aa" aria-hidden="true">A<small>a</small></span> : <span className="tps-ico" aria-hidden="true"><Icon id={ART[k]} size={34} /></span>
const LBL = { mono:'Mono audio',gentle:'Gentle mix', animals:"Animals",villagers:"Villagers",footsteps:"Footsteps",interface:"Interface", activityCaptions:'Sound captions', quietFishing:'Quiet fishing', autoFish:'Auto-fish', gentleTiming:'Longer timing windows', volume: 'Volume', music: 'Music', sfx: 'Sounds', ambience: 'Ambience', muted: 'Mute all', textScale: 'Text size', minimap: 'Minimap', reduceMotion: 'Calmer motion', autoCook: 'Auto-cook', camFollow: 'Camera follows her', highMarketView: 'Higher market entrance view' }
function Slider({ k, v, set, dim }) {
  return <label className={'tps-row' + (dim ? ' dim' : '')}><Ico k={k} /><span className="tps-l">{LBL[k]}</span>
    <input type="range" min="0" max="1" step="0.05" value={v} onChange={e => set(k, +e.target.value)} style={{ '--v': v * 100 + '%' }} aria-label={LBL[k]} aria-valuetext={Math.round(v*100)+'%'} />
    <span className="tps-pct">{Math.round(v * 100)}</span></label>
}
function Toggle({ k, v, set }) {
  return <div className="tps-row"><Ico k={k} /><span className="tps-l">{LBL[k]}</span>
    <button className="tps-sw" role="switch" aria-checked={!!v} aria-label={LBL[k]} onClick={() => set(k, !v)}><i /></button></div>
}
export function SettingsPanel({ guidance, onGuidance, output, onOutput, onReset, layers, onLayer, value = {}, onChange, onClose, onTutorial }) {
  useEffect(() => { const k = (e) => { if (e.key === 'Escape') onClose && onClose() }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [onClose])
  const set = (k, v) => onChange && onChange({ [k]: v }), muted = !!value.muted, has = (k) => value[k] !== undefined
  return <Card className="tps" label="Settings" title="Settings" close={onClose} foot={<button className="pk-pill" onClick={onClose}>Done</button>}>
        <IconDefs />
        <h3 className="tps-h">Sound</h3>
        <Slider k="volume" v={value.volume ?? 1} set={set} dim={muted} />
        <Slider k="music" v={value.music ?? 1} set={set} dim={muted} />
        {has('sfx') && <Slider k="sfx" v={value.sfx} set={set} dim={muted} />}
        {layers && Object.entries(layers).map(([k, v]) =>
          <Slider key={k} k={k} v={v} set={onLayer} dim={muted} />)}
        {!layers && has('ambience') && <Slider k="ambience" v={value.ambience} set={set} dim={muted} />}
        <Toggle k="muted" v={muted} set={set} />
        <Toggle k="activityCaptions" v={!!value.activityCaptions} set={set} />
        {output && <>
          <Toggle k="mono" v={output.mono} set={onOutput} />
          <Toggle k="gentle" v={output.gentle} set={onOutput} />
          <p className="tps-help">Mono plays both sides together. Gentle mix softens loud peaks, crowds and background sounds.</p>
          <button className="tps-reset" onClick={onReset}>Reset layer levels</button>
          <p className="tps-help">Resets Ambience, Animals, Villagers, Footsteps and Interface on this device.</p>
        </>}
        <h3 className="tps-h">Gameplay</h3>
        {onGuidance && <GuidanceControl value={guidance} onChange={onGuidance}/>}
        {has('autoCook') && <Toggle k="autoCook" v={!!value.autoCook} set={set} />}
        <Toggle k="autoFish" v={!!value.autoFish} set={set} />
        <Toggle k="quietFishing" v={!!value.quietFishing} set={set} />
        <Toggle k="gentleTiming" v={!!value.gentleTiming} set={set} />
        <p className="tps-help">With Auto-fish she casts, hooks and lands the fish on her own, so you can just watch. Quiet fishing hooks automatically and limits tension. Longer windows give you more time to hook fish and taste dishes.</p>
        <h3 className="tps-h">Reading &amp; view</h3>
        <div className="tps-row seg"><Ico k="textScale" /><span className="tps-l">{LBL.textScale}</span>
          <div className="tps-seg" role="radiogroup" aria-label="Text size">{SIZES.map(([s, n]) => <button key={s} role="radio" aria-checked={Math.abs((value.textScale ?? 1) - s) < 0.01} className={Math.abs((value.textScale ?? 1) - s) < 0.01 ? 'on' : ''} onClick={() => set('textScale', s)} style={{ fontSize: 15 * s + 'px' }}>{n}</button>)}</div></div>
        <p className="tps-sample" style={{ fontSize: 20 * (value.textScale ?? 1) + 'px' }}>“The wind smells of rain and warm bread.”</p>
        {has('minimap') && <Toggle k="minimap" v={value.minimap} set={set} />}
        <Toggle k="reduceMotion" v={!!value.reduceMotion} set={set} />
        <Toggle k="camFollow" v={value.camFollow !== false} set={set} />{/* on unless switched off: the camera eases round behind her when you leave it alone */}
        <Toggle k="highMarketView" v={!!value.highMarketView} set={set} />
        {onTutorial && <div className="tps-row"><Ico k="note" /><span className="tps-l">Grandma's welcome note</span><button className="pc-do" onClick={onTutorial}>Read again</button></div>}
  </Card>
}
export default SettingsPanel

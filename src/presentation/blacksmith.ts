import {type Gear,type Profile,colors} from '../meta'
import {cue} from './audio'
import type {Goal} from '../domain/shopPlan'
import {commitSmithing,type SmithCommit} from '../application/smithing'
import {openDetail} from './dock'
import {chooseFusion} from './fusion'
import {pairIds,type Pair} from '../domain/targetFusion'
import {salvage} from './salvage'
import {showFusionReward} from './fusionReward'
import './workshop.css'
import {slotBench,shineUpgrade} from './slotBench'
import {gearArt} from '../gearArt'
import {gearGuide} from './gearGuide'
import './gearCompare.css'
import {stationArt} from './tuningArt'
import './blacksmith.css'

export const tuningLabel='장비 튜닝'
export const smithMark=()=>`<svg class="smith-mark" viewBox="0 0 56 56" aria-hidden="true" stroke="#130f39" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.7">
 <g transform="rotate(-9 27 29)">
  <path fill="#70fff1" d="M9 16h5V8h6v7h5V8h6v7h5V8h6v10h7v6h-7v5h7v6h-7v5h7v6h-9v6h-6v-6h-5v6h-6v-6h-5v6h-6v-8H5v-6h7v-5H5v-6h7v-5H5v-6Z"/>
  <rect x="10" y="12" width="35" height="35" rx="7" fill="#6264ee"/>
  <rect x="10" y="10" width="35" height="33" rx="7" fill="#6efffa"/>
  <rect x="15" y="15" width="25" height="23" rx="4" fill="#294587" stroke="#168da9" stroke-width="2"/>
  <path d="M13 23v-6q0-4 5-4h9" fill="none" stroke="#fff" stroke-width="2"/>
 </g>
 <path fill="#ff9b38" d="M28 19A13 13 0 0 1 43 6l-8 9 6 6 9-8a13 13 0 0 1-15 16L18 47C10 53 3 44 9 37l19-15Z"/>
 <path fill="#ffdf57" d="M28 17A13 13 0 0 1 43 4l-8 9 6 6 9-8a13 13 0 0 1-15 16L17 44C10 50 4 42 10 36l18-16Z"/>
 <path fill="none" d="m13 36 16-15m2-5q0-6 6-8" stroke="#fff9bf" stroke-width="3"/>
 <circle cx="14.5" cy="40" r="2.5" fill="#53376d" stroke="none"/>
 <path fill="#fff" d="m10 2 1.8 5.1L17 9l-5.2 1.8L10 16l-1.9-5.2L3 9l5.1-1.9Z" stroke="#431674" stroke-width="1.2"/>
 <path fill="#fff7a2" d="m47 34 1.6 5.4L54 41l-5.4 1.6L47 48l-1.6-5.4L40 41l5.4-1.6Z" stroke-width="1.2"/>
</svg>`

type Tab='upgrade'|'fusion'|'salvage'
type Options={
 tab?:Tab,initial?:Gear,save:()=>boolean,ask:(goal:Goal)=>void,
 change:(message:string,piece?:Gear)=>void
}
const tabs=[['upgrade','강화'],['fusion','합성'],['salvage','분해']] as const

export function openBlacksmith(s:Profile,options:Options){
 const {initial,save,ask,change}=options
 let tab:Tab=options.tab||'upgrade',selected=initial
 const skipped:Pair[]=[]
 let returning:Gear|undefined
 let refreshSlot:(()=>boolean)|undefined
 const box=document.createElement('dialog')
 box.className='smithy'
 box.setAttribute('aria-label',tuningLabel)
 box.innerHTML=`<div class="smith-top">${smithMark()}<b>${tuningLabel}</b><button data-help aria-label="강화·합성·분해 안내">?</button><button data-close aria-label="닫기">×</button></div>
  <div class="smith-tabs" role="group" aria-label="${tuningLabel} 작업">${tabs.map(([id,name])=>'<button data-forge-tab="'+id+'">'+stationArt[id]+name+'</button>').join('')}</div>
  <div class="smith-status" aria-live="polite" role="status"></div><div class="smith-body"></div>`
 const find=(q:string)=>box.querySelector<HTMLElement>(q)!
 const status=find('.smith-status')
 const close=()=>box.close()
 const message=(text:string,piece?:Gear,bad=false)=>{
  status.classList.remove('spoken');status.replaceChildren()
  status.classList.toggle('error',bad)
  if(piece)status.insertAdjacentHTML('beforeend',gearArt(piece.id))
  status.append(text)
  status.style.setProperty('--result',bad?'#ffaca6':piece?colors[piece.rank]:'#84ffe0')
 }
 const retry=(text:string)=>{draw();message(text,undefined,true)}
 function draw(batch=false){
  if(!box.open)return
  status.classList.remove('spoken');status.replaceChildren()
  if(selected&&!s.bag.includes(selected))selected=undefined
  if(returning&&!s.bag.includes(returning))returning=undefined
  box.dataset.station=tab
  for(const [id] of tabs)find('[data-forge-tab="'+id+'"]').setAttribute('aria-pressed',String(tab===id))
  const pane=document.createElement('div')
  pane.className='smith-body'
  find('.smith-body').replaceWith(pane)
  const commit:SmithCommit=execute=>{
   if(!pane.isConnected||!box.open)return
   const {result,error}=commitSmithing(s,save,execute)
   if(!result){retry(error!);return}
   if(result.reward)cue(result.piece&&result.piece.rank>=4?'legend':'reward',.57,.5,1,'fusion',true)
   else if(result.enhanced)cue('chime',.51,.24,1.08)
   else cue('collect',.42,.28,.88)
   if(result.piece)selected=result.piece
   if(tab==='salvage'&&returning){
    selected=returning;returning=undefined;tab='upgrade'
   }
   change(result.message,result.piece)
   if(result.reward){showFusionReward(pane,s,result.reward,()=>draw(),()=>draw(true),pairIds(skipped));return}
   draw()
   if(result.enhanced&&result.piece){
    shineUpgrade(box,result.piece.lv)
    status.classList.add('spoken');status.textContent=result.message
   }else message(result.message,result.piece)
  }
  refreshSlot=undefined
  if(tab==='upgrade'){
   refreshSlot=slotBench(pane,s,selected,commit,ask,g=>{selected=g;status.classList.remove('spoken');status.replaceChildren()},
    g=>{returning=g;tab='salvage';draw()},
    g=>{selected=g;tab='fusion';draw()})
  }else if(tab==='salvage'){
   salvage(pane,s,commit,()=>{if(returning){tab='upgrade';returning=undefined;draw()}else close()},returning)
  }else{
   chooseFusion(pane,s,selected,batch,commit,close,retry,save,skipped)
  }
 }
 for(const [id] of tabs)find('[data-forge-tab="'+id+'"]').onclick=()=>{
  if(id===tab)return
  returning=undefined;tab=id;draw()
 }
 find('[data-help]').onclick=()=>gearGuide(s)
 find('[data-close]').onclick=close
 box.onclose=()=>box.remove()
 document.body.append(box)
 openDetail(box)
 draw()
 find('[data-forge-tab="'+tab+'"]').focus({preventScroll:true})
 return ()=>{
  if(!box.open||!box.isConnected)return false
  if(refreshSlot?.())draw()
  return true
 }
}

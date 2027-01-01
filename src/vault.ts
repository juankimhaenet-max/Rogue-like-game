import relics from './data/relics.json'
import type {Profile} from './meta'
import {byGrade,effectText,levelOf,maxCopies,totalOwned,collectionForce,progressOf,relicForce} from './domain/relics'
import {exhibit,inspectRelic,stars,collectionStatus,gradeStyle,gradeBadge} from './presentation/relicExhibit'
import {ticketIcon} from './presentation/relicTickets'
import {menuHeader} from './presentation/menuHeader'
import './vault.css'
import './presentation/relicGrades.css'

export function vault(panel:HTMLElement,s:Profile,draw:()=>void){
 panel.hidden=false
 panel.className='vault archive-room rush-panel'
 const collected=totalOwned(s)
 const pieces=byGrade.map(({id,name,short,grade})=>{
  const copies=s.vault[id].copies,level=levelOf(copies)
  const state=level?(copies===maxCopies?'max':'owned'):'missing'
  const effect=effectText(id,level||1)
  const {maxed,filled,need}=progressOf(copies)
  return `<button type="button" class="display-piece" data-relic="${id}" data-rarity="${grade}" data-state="${state}"
   aria-label="${grade} 등급 ${name} ${level?level+'단계':'미보유'} · ${effect} · 최종 피해 +${relicForce(id,level||1)}%" style="${gradeStyle(id)}">
   <span class="glass-case">${exhibit(id)}</span>${gradeBadge(id)}
   <span class="nameplate"><b>${short}</b>${level?stars(level):'<small>미보유</small>'}
    <span class="plate-effect">${effect}</span>
     <span class="plate-progress"><progress value="${maxed?1:filled}" max="${maxed?1:need}" aria-label="다음 단계"></progress><small>${maxed?'MAX':filled+'/'+need}</small></span></span>
  </button>`
 }).join('')
 panel.innerHTML=`<article>${menuHeader('vault','유물 진열장','수집 '+collected+' / '+relics.length,s)}
  <div class="archive-counter"><span><b>최종 피해 +${collectionForce(s)}%</b> 로비 · 전투 자동 적용</span>
   <button data-status>수집 현황 ›</button></div>
  <div class="showcase" aria-label="유물 12종">${pieces}</div>
  <div class="archive-foot">
   <button class="vault-goto" data-open-draw>유물 뽑기 <span>${ticketIcon} ${s.relicTickets}</span></button>
  </div></article>`
 panel.querySelectorAll<HTMLButtonElement>('[data-relic]').forEach(b=>b.onclick=()=>inspectRelic(s,Number(b.dataset.relic)))
 panel.querySelector<HTMLButtonElement>('[data-status]')!.onclick=()=>collectionStatus(s)
 panel.querySelector<HTMLButtonElement>('[data-open-draw]')!.onclick=draw
}

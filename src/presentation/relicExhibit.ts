import relics from '../data/relics.json'
import type {Profile} from '../meta'
import {effectText,maxTier,progressOf,thresholds,valueText} from '../domain/relics'
import {openDetail} from './dock'

// The ink on the bottom row starts a little above a regular 4x3 grid.
const rows=[0,367,708,1086]
const columns=[[0,363,724,1091,1448],[0,359,721,1096,1448],[0,360,720,1080,1448]]
export function exhibit(id:number){
 const r=Math.floor(id/4),c=id%4,x=columns[r][c],y=rows[r]
 const w=columns[r][c+1]-x,h=rows[r+1]-y
 return `<i class="relic-art" aria-hidden="true" style="--tint:${relics[id].color};background-size:${144800/w}% ${108600/h}%;background-position:${x*100/(1448-w)}% ${y*100/(1086-h)}%"></i>`
}
export function stars(level:number){
 const slots=5,red=Math.max(0,level-slots),lit=Math.min(slots,level)
 return `<span class="relic-stars" role="img" aria-label="${level}단계">${red?`<span class="red-stars" aria-hidden="true">${'★'.repeat(red)}</span>`:''}<span class="gold-stars" aria-hidden="true">${'★'.repeat(lit-red)}</span><i aria-hidden="true">${'★'.repeat(slots-lit)}</i></span>`
}
export function detailSheet(title:string,contents:string,cls=''){
 const sheet=document.createElement('dialog')
 sheet.className='archive-dialog '+cls
 sheet.setAttribute('aria-label',title)
 sheet.innerHTML=`<div class="archive-head"><h2>${title}</h2><button aria-label="닫기" type="button">×</button></div>
 <div class="archive-scroll" tabindex="0">${contents}</div>`
 const close=sheet.querySelector('button')!
 close.onclick=()=>sheet.close()
 const opener=document.activeElement
 sheet.addEventListener('close',()=>{
  sheet.remove()
  if(opener instanceof HTMLElement&&opener.isConnected&&!opener.closest('[inert]'))opener.focus({preventScroll:true})
 })
 document.body.append(sheet)
 openDetail(sheet)
 close.focus({preventScroll:true})
 return sheet
}
export const stepText=(copies:number)=>{
 const p=progressOf(copies)
 return p.maxed?'최고 단계':p.level?'다음 단계까지 '+p.left+'개':'첫 획득 시 1단계'
}
export function inspectRelic(s:Profile,id:number){
 const item=relics[id],copies=s.vault[id].copies
 const {level,maxed,need,filled}=progressOf(copies)
 const current=level?effectText(id,level):'미보유'
 const table=thresholds.map((n,i)=>`<div class="tier-row" data-tier="${i+1}" data-state="${level===i+1?'here':level>i?'done':level===i?'next':'later'}">
  <b>${i+1}단계</b>${stars(i+1)}<span>누적 ${n}개</span><strong>${valueText(id,i+1)}</strong></div>`).join('')
 detailSheet('유물 정보',`<div class="specimen" style="--tint:${item.color}">
   <div class="relic-podium">${exhibit(id)}</div><small>${item.alias}</small>
   <h3>${item.name}</h3>${stars(level)}
   <div class="specimen-bonus">${level?current:'첫 획득 시 '+effectText(id,1)}</div><p>${item.desc}</p></div>
   <div class="tier-data"><div class="tier-head"><b>${level?level+'단계':'미보유'}</b><small>누적 ${copies}개</small></div>
   <progress max="${maxed?1:need}" value="${maxed?1:filled}" aria-label="다음 단계 진행도"></progress>
   <div class="tier-caption">${stepText(copies)}${!maxed?' · '+filled+'/'+need:''}</div>
   <h4>${item.label} <span>로비 · 전투 자동 적용</span></h4>${table}
   <p>6단계부터 노란 별이 하나씩 빨간 별로 바뀌어요. ${maxTier}단계에 도달한 유물은 뽑기에서 빠져요.</p></div>`,'relic-spec')
}
export function collectionStatus(s:Profile){
 const rows=relics.map(({id,name,short})=>{
  const {copies}=s.vault[id],{level,filled,need,left,maxed}=progressOf(copies)
  const note=maxed?'완성':left+'개 더'
  return `<div class="collection-line" data-collection-id="${id}" data-state="${maxed?'max':level?'owned':'missing'}">
   <div class="collection-item">${exhibit(id)}<div><b>${short}</b>${level?stars(level):'<small>미보유</small>'}</div></div>
   <b class="owned-copies">${copies}개</b>
   <div class="copy-gauge"><div><span>${maxed?level+'단계':filled+' / '+need}</span><strong>${note}</strong></div>
    <progress aria-label="${name} 다음 단계 진행도" max="${maxed?1:need}" value="${maxed?1:filled}"></progress>
   </div></div>`
 }).join('')
 detailSheet('수집 현황',`<div class="collection-labels"><span>유물 · 단계</span><span>누적</span><span>다음 단계까지</span></div>${rows}`,'collection-status')
}

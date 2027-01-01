import relics from '../data/relics.json'
import type {Profile} from '../meta'
import {byGrade,effectText,relicForce,maxTier,progressOf,thresholds,valueText,statGain,relicBand,drawChance,refund} from '../domain/relics'
import rules from '../data/relicSkills.json'
import {openDetail} from './dock'

export const gradeStyle=(id:number)=>'--tone:'+relicBand(id).color+';--tint:'+relics[id].color
export const gradeBadge=(id:number)=>`<span class="relic-grade" data-rarity="${relics[id].grade}" style="--tone:${relicBand(id).color}">${relics[id].grade}</span>`
export function traitText(id:number,level:number){
 const value=statGain(id,level||1),r=rules
 switch(relics[id].stat){
  case 'hp':return '최대 체력이 '+value+' 늘어납니다. 장비와 대원 능력치를 합산한 뒤 체력 상한이 적용됩니다.'
  case 'attack':return '공격력이 '+value+'% 높아집니다. 장비와 대원 능력치를 합산한 뒤 공격력 상한이 적용됩니다.'
  case 'gold':return '로비의 시간 보상과 첫 돌파 보상, 전투 정산에서 받는 골드가 '+value+'% 늘어납니다.'
  case 'relicPen':return '직접 타격 '+r.relicPen.hits+'회마다 반드시 치명타가 터지고, 그 타격의 치명타 피해 배율이 '+value+'%p 올라갑니다.'
  case 'relicScan':return '첫 피격의 피해를 '+value+'% 막습니다. '+r.relicScan.cooldown+'초 후 다시 발동할 수 있습니다. 회피한 공격에는 소모되지 않습니다.'
  case 'relicRecycle':return '체력이 줄었을 때 적을 처치하면 최대 체력의 '+value+'%를 회복합니다. 재사용 '+r.relicRecycle.cooldown+'초.'
  case 'relicCore':return '이번 공격으로 체력이 '+r.relicCore.threshold+'% 이하가 된다면, 피해를 받기 전에 최대 체력의 '+value+'%만큼 보호막을 얻습니다. 재사용 '+r.relicCore.cooldown+'초.'
  case 'relicEcho':return '직접 타격 '+r.relicEcho.hits+'회마다 살아 있는 같은 적에게 해당 타격의 '+value+'%만큼 추가 피해를 줍니다.'
  case 'relicPrism':return '직접 공격한 위치에 물감이 터져 대상과 주변 적 최대 '+r.relicPrism.targets+'명에게 해당 타격의 '+value+'%만큼 추가 피해를 줍니다. 재사용 '+r.relicPrism.cooldown+'초.'
  case 'relicRestore':return '쓰러지면 최대 체력의 '+value+'%로 부활하고 '+r.relicRestore.invincible+'초 동안 무적이 됩니다. 로비는 구역 도전마다, 전투는 한 판에 한 번 발동합니다.'
  case 'relicPlayback':return '적을 직접 맞히면 '+r.relicPlayback.duration+'초 동안 새로 시작하는 무기 공격 대기시간이 '+value+'% 짧아집니다. 재사용 '+r.relicPlayback.cooldown+'초.'
  case 'relicEncore':return '피해를 준 뒤 정예나 보스의 남은 체력이 '+value+'% 이하면 즉시 처치합니다. 최종 보스에게도 적용됩니다.'
 }
 return effectText(id,level||1)
}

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
  <b>${i+1}단계</b>${stars(i+1)}<span>누적 ${n}개</span><strong>${valueText(id,i+1)}</strong><strong>+${relicForce(id,i+1)}%</strong></div>`).join('')
 detailSheet('유물 정보',`<div class="specimen" data-rarity="${item.grade}" style="${gradeStyle(id)}">
   <div class="relic-podium">${gradeBadge(id)}${exhibit(id)}</div><small>${item.alias}</small>
   <h3>${item.name}</h3>${stars(level)}
   <div class="specimen-bonus">${level?current:'첫 획득 시 '+effectText(id,1)}</div>
   <div class="relic-force">최종 피해 +${relicForce(id,level||1)}%${!maxed&&level?' → +'+relicForce(id,level+1)+'%':''}</div>
   <p class="relic-rule">${traitText(id,level)}</p></div>
   <div class="tier-data"><div class="tier-head"><b>${level?level+'단계':'미보유'}</b><small>누적 ${copies}개</small></div>
   <progress max="${maxed?1:need}" value="${maxed?1:filled}" aria-label="다음 단계 진행도"></progress>
   <div class="tier-caption">${stepText(copies)}${!maxed?' · '+filled+'/'+need:''}</div>
   <h4>로비 · 전투 자동 적용 <span>${item.label}　/　최종 피해</span></h4>${table}
   <p>개별 등장 확률 ${drawChance(id).toFixed(2)}% · 6단계부터 빨간 별로 바뀌어요.<br>${maxTier}단계 완성 후 중복은 레드다이아 ${refund}개로 돌려드려요.</p><p class="relic-lore">${item.desc}</p></div>`,'relic-spec')
}
export function collectionStatus(s:Profile){
 const rows=byGrade.map(({id,name,short})=>{
  const {copies}=s.vault[id],{level,filled,need,left,maxed}=progressOf(copies)
  const note=maxed?'완성':left+'개 더'
  return `<div class="collection-line" data-collection-id="${id}" data-state="${maxed?'max':level?'owned':'missing'}" style="${gradeStyle(id)}">
   <div class="collection-item">${exhibit(id)}<div><b>${gradeBadge(id)}${short}</b>${level?stars(level):'<small>미보유</small>'}</div></div>
   <b class="owned-copies">${copies}개</b>
   <div class="copy-gauge"><div><span>${maxed?level+'단계':filled+' / '+need}</span><strong>${note}</strong></div>
    <progress aria-label="${name} 다음 단계 진행도" max="${maxed?1:need}" value="${maxed?1:filled}"></progress>
   </div></div>`
 }).join('')
 detailSheet('수집 현황',`<div class="collection-labels"><span>유물 · 단계</span><span>누적</span><span>다음 단계까지</span></div>${rows}`,'collection-status')
}

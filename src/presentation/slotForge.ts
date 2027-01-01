import {slots,type Profile,type Gear,gear,upgradeCost,price,balance,grades,scrollYield} from '../meta'
import {icon} from '../lobby'
import {walletGem} from './lobbyArt'
import {amount} from './menuHeader'
import './slotForge.css'

// Silhouettes stay readable at the 20px size used on the receipt.
const seals=[
 'M2 6h16v9H2zM4 8v2h2V8zm4 0v2h3V8zm5 0v2h3V8zM6 12v1h8v-1Z',
 'M6 2q4 6 8 0l6 4-3 5-2-1v8H5v-8l-2 1-3-5Z',
 'M2 12C2 1 16 0 16 11l4 3-2 2-6-3H3Z',
 'M5 18V13L1 8q0-2 2-2l3 2V3q1-2 3 0v3h1V2q2-2 3 1v4h1V4q2-1 3 1v7l-3 6Z',
 'M1 3h3l2 4 4 3 4-3 2-4h3l-4 6-3 2 3 3-5 5-5-5 3-3-4-2Z',
 'M1 10a9 8 0 1 0 18 0 9 8 0 1 0-18 0M4 10a6 5 0 1 0 12 0 6 5 0 1 0-12 0M7 12h6v6H7Z',
 'M3 3h7l1 6 7 3 1 5H2v-5Z',
 'M4 5h2V2h8v3h2l2 5v8H2v-8ZM8 4v2h4V4Zm-3 7v2h10v-2Z'
]
const inks=['#ff786c','#55d9ff','#baa7ff','#ff98d8','#ffcf54','#57edc4','#93ed68','#ffb269']
const stamps=seals.map((d,i)=>`<svg class="scroll-stamp" viewBox="0 0 40 40" aria-hidden="true">
 <g transform="rotate(-12 20 20)" stroke-linejoin="round" stroke="#160f3b" stroke-width="2">
 <path fill="#ffd079" d="M7 4H32V31L28 36H5L8 30V7Z"/>
 <path fill="#fff2b6" stroke="none" d="M10 7H30V30H10Z"/>
 <path fill="${inks[i]}" d="M6 3H32Q35 3 34 10H10Q11 5 6 5Q2 6 6 10L8 9V4ZM4 29H28Q26 36 32 36H7Q2 36 4 29Z"/>
 <path fill="#372355" fill-rule="evenodd" stroke="none" transform="translate(10.5 10) scale(.94)" d="${d}"/>
 </g></svg>`)
export const scrollMark=(slot:number)=>stamps[slot]
export const scrollSummary=(values:number[],earned=false)=>values.map((v,i)=>earned&&!v?'':`<div>${stamps[i]}${slots[i]} <b>${earned?'+':''}${amount(v)}</b></div>`).join('')
export function tuningStock(s:Profile,slot:number){
 const row=(key:string,mark:string,name:string,value:number)=>
  `<div data-held="${key}" title="${name} ${value.toLocaleString('ko-KR')}">${mark}<span>${name}</span><b>${amount(value)}</b></div>`
 return `<div role="group" class="tune-stock" aria-label="보유 재화"><strong>보유 재화</strong>
  ${row('gold',icon('coin'),'골드',s.gold)}
  ${row('blue',walletGem,'다이아',s.alloy)}
  ${row('scroll',scrollMark(slot),slots[slot]+' 스크롤',s.smith.scrolls[slot])}</div>`
}
export function upgradeLedger(s:Profile,g:Gear){
 const slot=gear[g.id].slot,c=upgradeCost(g,g.lv+1,s)
 const row=(mark:string,label:string,held:number,required:number)=>
  `<div data-missing="${held<required}" aria-label="${label} ${required}${held<required?' · '+amount(required-held)+' 부족':''}">
    <div>${mark}${label}</div><b>${amount(required)}</b></div>`
 return `<div class="slot-cost" role="group" aria-label="한 단계 강화 비용">${row(icon('coin'),'골드',s.gold,c.gold)}${row(walletGem,'다이아',s.alloy,c.alloy)}${row(stamps[slot],slots[slot]+' 스크롤',s.smith.scrolls[slot],c.scrolls)}</div>`
}
export function scrollGuide(s:Profile){
 const {credit,scrolls}=s.smith
 return `<p><b>부위 스크롤</b> · 장비를 분해하면 해당 부위 스크롤과 골드, 고유 무기 부품을 얻어요.</p>
  <div class="scroll-summary">${scrollSummary(scrolls)}</div>
  ${credit.gold?'<p>기존 강화 이관 완료 · 부위별 최고 강화를 유지하고 중복 투자분 골드 '+amount(credit.gold)+' · 다이아 '+amount(credit.blue)+'를 반환했어요.</p>':''}
  <p><b>부위별 누적 강화 비용</b><br>+0부터 각 등급 한도까지 필요한 수량이에요.</p>
  <div class="upgrade-ladder"><b>한도</b><b>골드</b><b>다이아</b><b>스크롤</b>
  ${balance.gearCaps.map(n=>{const x=price(n);return '<div>+'+n+'</div><div>'+amount(x.gold)+'</div><div>'+amount(x.alloy)+'</div><div>'+amount(x.scrolls)+'</div>'}).join('')}</div>
  <p>분해량 · ${grades.map((name,i)=>name+' '+scrollYield(i)+'장').join(' / ')}</p>`
}

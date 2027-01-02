import {publicBeta,shopOpen} from '../application/storeAccess'
import type {Profile} from '../meta'
import {offers,ticketLimit,unfilled,refund,maxTier} from '../domain/relics'
import {walletGem} from './lobbyArt'
import './ticketShop.css'

// Foil pass sized for the 20px cost badge as well as the full checkout.
export const ticketIcon=`<svg aria-hidden="true" viewBox="0 0 94 64" class="relic-ticket">
 <g transform="rotate(-10 47 32)" stroke-linejoin="round">
 <path fill="#ffad26" stroke="#090e2e" stroke-width="5" d="M5 8H89V24a8 8 0 0 0 0 16V56H5V40a8 8 0 0 0 0-16Z"/>
 <path fill="#fff295" d="M6 8h82v9H6z"/><path fill="#122958" stroke="#884023" stroke-width="2.5" d="M11 14H83V21a14 14 0 0 0 0 22V50H11V43a14 14 0 0 0 0-22Z"/>
 <path fill="#305f9d" d="M20 16H46L25 48h-7l8-15zM53 16h10L42 48h-9Z"/>
 <path stroke="#fce589" stroke-width="3" stroke-dasharray="4 3" d="M67 12v40"/>
 <path fill="#46f2de" stroke="#fff397" stroke-width="3" d="M41 15l7 10 10 7-10 7-7 10-7-10-10-7 10-7z"/>
 <path fill="#225dba" d="M41 20v12H29zM41 44V32H53Z"/>
 <path stroke="#fff8cc" stroke-width="2" d="M73 25v14m4-11v8"/>
 </g></svg>`
const red=`<i class="crimson-gem" aria-hidden="true">${walletGem}</i>`
const num=(n:number)=>n.toLocaleString('ko-KR')
export type TicketPack=typeof offers[number]
export function ticketStock(s:Profile){
 const room=ticketLimit(s)
 const pack=(o:TicketPack)=>{
  const cash=!o.diamonds,limit=room<o.tickets,lack=o.diamonds-s.core
  const action=limit?'수량 한도':cash?'0원 구매':lack>0?num(lack)+'개 부족':'교환'
  const price=cash?'베타 무료':'레드다이아 '+num(o.diamonds)+'개'
  return `<div class="ticket-offer" data-kind="${cash?'cash':'exchange'}">
   <div class="pass-stack">${o.tickets>1?ticketIcon:''}${ticketIcon}</div>
   <div><b>${o.name}</b><small>${cash?'레드다이아 차감 없음':red+price}</small></div>
   <button data-offer="${o.id}" aria-label="${o.name} ${price} ${action}" ${limit||lack>0?'disabled':''}>${action}</button>
  </div>`
 }
 return `<div class="ticket-shop">
  <div class="ticket-account"><div>${ticketIcon}<span>유물 티켓 <b>${s.relicTickets}장</b></span></div>
   <button data-to-draw>뽑기 가기 ›</button></div>
  <p>${!room?'티켓 보유 한도에 도달했어요.':!unfilled(s)?'전부 완성 · 뽑기 보상은 레드다이아 '+refund+'개뿐이에요.':'티켓 1장당 1회 뽑기 · 추가 구매 가능 '+num(room)+'장'}</p>
  ${shopOpen()?'<h3>0원 구매 <small>'+(publicBeta?'베타 무료':'로컬 체험 · 계정 이전 불가')+'</small></h3>'+offers.filter(o=>!o.diamonds).map(pack).join(''):''}
  <div class="exchange-credit"><h3>레드다이아 교환</h3>
   ${room&&shopOpen()?`<button data-offer="cash-red" aria-label="레드다이아 ${num(s.core)}개 보유 · 0원 충전">${red}${num(s.core)} <b>＋ 충전</b></button>`:
    `<small>${red} ${num(s.core)}개 보유</small>`}
  </div>
  ${offers.filter(o=>o.diamonds).map(pack).join('')}
  <p>${maxTier}단계 유물 중복 시 레드다이아 ${refund}개 페이백</p><button data-ticket-odds>유물 확률 정보</button></div>`
}
export function ticketSlip(o:TicketPack,date:string,paidRed?:number,quantity=1){
 return `<div class="shop-slip ticket-slip"><div><b>유물 티켓 ${num(o.tickets*quantity)}장</b><small>${date}${quantity>1?' · '+quantity+'묶음':''}</small></div>
  <b>${o.diamonds?red+'−'+num(paidRed??o.diamonds):'0원'}</b><strong>${o.diamonds?'교환':'구매'}</strong></div>`
}

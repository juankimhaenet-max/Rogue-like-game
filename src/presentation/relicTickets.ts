import {mockEnabled} from '../application/growth'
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
   <div><b>${o.name}</b><small>${cash?'현금 상품 · 0원':red+price}</small></div>
   <button data-offer="${o.id}" aria-label="${o.name} ${price} ${action}" ${limit||lack>0?'disabled':''}>${action}</button>
  </div>`
 }
 return `<div class="ticket-shop">
  <div class="ticket-account"><div>${ticketIcon}<span>유물 티켓 <b>${s.relicTickets}장</b></span></div>
   <button data-to-draw>뽑기 가기 ›</button></div>
  <p>${!room?'티켓 보유 한도에 도달했어요.':!unfilled(s)?'전부 완성 · 뽑기 보상은 레드다이아 '+refund+'개뿐이에요.':'티켓 1장당 1회 뽑기 · 추가 구매 가능 '+num(room)+'장'}</p>
  <div class="exchange-credit"><h3>레드다이아 교환</h3>
   ${room&&mockEnabled()?`<button data-offer="cash-red" aria-label="레드다이아 ${num(s.core)}개 보유 · 0원 충전">${red}${num(s.core)} <b>＋ 충전</b></button>`:
    `<small>${red} ${num(s.core)}개 보유</small>`}
  </div>
  ${offers.filter(o=>o.diamonds).map(pack).join('')}
  ${mockEnabled()?'<h3>0원 구매 <small>로컬 체험 · 계정 이전 불가</small></h3>'+offers.filter(o=>!o.diamonds).map(pack).join(''):''}
  <p>${maxTier}단계 유물 중복 시 레드다이아 ${refund}개 페이백</p><button data-ticket-odds>유물 확률 정보</button></div>`
}
export function ticketDelta(s:Profile,o:TicketPack,confirm:boolean){
 const delta=(name:string,n:number,change:number)=>`<div><span>${name}</span><b>${num(n)} → <strong>${num(n+change)}</strong></b></div>`
 return `<div class="ticket-delta">${o.diamonds?delta('레드다이아',s.core+(confirm?0:o.diamonds),-o.diamonds):''}
  ${delta('유물 티켓',s.relicTickets-(confirm?0:o.tickets),o.tickets)}</div>`
}
export function ticketCheckout(s:Profile,o:TicketPack,confirm:boolean){
 const cash=!o.diamonds
 const total=cash?'베타 무료 · 실결제 0원':red+' 레드다이아 '+num(o.diamonds)+'개 '+(confirm?'사용':'사용 완료')
 const label=cash?'0원 구매':'교환하기'
 const title=confirm?(cash?'티켓 구매 확인':'티켓 교환 확인'):'유물 티켓 획득'
 return `<div class="checkout ticket-order" data-state="${confirm?'review':'earned'}" role="region" aria-label="${title}">
  <div class="order-body">
   <div class="ticket-award">${ticketIcon}</div><h3>${title}</h3><b>${o.name}</b>
   ${ticketDelta(s,o,confirm)}
   ${confirm?'<button data-ticket-odds>유물 확률 정보 ›</button>':''}
   <small>${cash?'실제 청구와 레드다이아 차감이 없어요.':'보유한 레드다이아만 사용해요.'}</small>
   ${confirm&&!unfilled(s)?'<small>모든 유물이 완성되어 뽑기 시 레드다이아 '+num(o.tickets*refund)+'개만 받아요.</small>':''}
  </div>
  <div class="order-actions"><div class="total">${total}</div>
   <p>${confirm?'구매한 티켓은 뽑기에서 직접 사용할 수 있어요.':'티켓을 저장했어요. 뽑기에서 바로 사용할 수 있어요.'}</p>
   ${confirm?`<button class="primary" data-confirm>${label}</button><button data-cancel>취소</button>`:
    '<button class="primary" data-to-draw>뽑기 가기</button><button data-cancel>확인</button>'}
  </div></div>`
}
export function ticketSlip(o:TicketPack,date:string,paidRed?:number){
 return `<div class="shop-slip ticket-slip"><div><b>${o.name}</b><small>${date}</small></div>
  <b>${o.diamonds?red+'−'+num(paidRed??o.diamonds):'0원'}</b><strong>${o.diamonds?'교환':'구매'}</strong></div>`
}

import type {Profile} from '../meta'
import {offers,ticketLimit,unfilled,batch,maxTier} from '../domain/relics'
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
const won=(n:number)=>n.toLocaleString('ko-KR')+'원'
export type TicketPack=typeof offers[number]
export function ticketStock(s:Profile){
 const room=ticketLimit(s)
 const pack=(o:TicketPack)=>{
  const cash=!!o.won,limit=room<o.tickets,lack=o.diamonds-s.core
  const disabled=limit||lack>0
  const action=limit?'수량 한도':cash?'0원 체험':lack>0?lack+'개 부족':'교환'
  const price=cash?won(o.won):'레드다이아 '+o.diamonds+'개'
  return `<div class="ticket-offer" data-kind="${cash?'cash':'exchange'}">
   <div class="pass-stack">${o.tickets>1?ticketIcon:''}${ticketIcon}</div>
   <div><b>${o.name}</b><small>${cash?'표시가 '+price:red+price}</small></div>
   <button data-offer="${o.id}" aria-label="${o.name} ${price} ${action}" ${disabled?'disabled':''}>${action}</button>
  </div>`
 }
 return `<div class="ticket-shop">
  <div class="ticket-account"><div>${ticketIcon}<span>보유 티켓 <b>${s.relicTickets}장</b></span></div>
   <button data-to-draw>뽑기 가기 ›</button></div>
  <p>${!unfilled(s)?'모든 유물이 '+maxTier+'단계예요.':!room?'모든 유물을 완성할 만큼 티켓이 있어요.':'1장으로 유물 1개 획득 · 추가 구매 가능 '+room+'장'}</p>
  <h3>레드다이아 교환 <small>${red} 보유 ${s.core.toLocaleString('ko-KR')}개</small></h3>
  ${offers.filter(o=>o.diamonds).map(pack).join('')}
  <h3>현금 상품 <small>베타 무료 · 실결제 0원</small></h3>
  ${offers.filter(o=>o.won).map(pack).join('')}
  <p>티켓은 12종의 유물을 모두 ${maxTier}단계로 채우는 데 필요한 만큼만 구매할 수 있어요.</p></div>`
}
export function ticketCheckout(s:Profile,o:TicketPack,confirm:boolean){
 const cash=!!o.won,fee=o.diamonds
 const total=cash?'베타 무료 · 실결제 0원':red+' 레드다이아 '+fee+'개 '+(confirm?'사용':'사용 완료')
 const label=cash?'0원으로 체험하기':'교환하기'
 const title=confirm?(cash?'베타 결제 확인':'티켓 교환 확인'):'유물 티켓 획득'
 const delta=(name:string,n:number,change:number)=>`<div><span>${name}</span><b>${n} → <strong>${n+change}</strong></b></div>`
 return `<div class="checkout ticket-order" data-state="${confirm?'review':'earned'}" role="region" aria-label="${title}">
  <div class="order-body">
   <div class="ticket-award">${ticketIcon}</div><h3>${title}</h3><b>${o.name}</b>
   <div class="ticket-delta">${cash?'':delta('레드다이아',s.core+(confirm?0:fee),-fee)}
    ${delta('유물 티켓',s.relicTickets-(confirm?0:o.tickets),o.tickets)}</div>
   <small>${cash?'베타 표시가 '+won(o.won)+' · 베타 기간에는 청구되지 않아요.':'레드다이아로 티켓을 교환해요. 실제 결제는 없어요.'}</small>
  </div>
  <div class="order-actions"><div class="total">${total}</div>
   <p>${confirm?'구매한 티켓은 뽑기에서 직접 사용할 수 있어요.':'티켓을 저장했어요. 뽑기에서 바로 사용할 수 있어요.'}</p>
   ${confirm?`<button class="primary" data-confirm>${label}</button><button data-cancel>취소</button>`:
    '<button class="primary" data-to-draw>뽑기 가기</button><button data-cancel>확인</button>'}
  </div></div>`
}
export function ticketSlip(o:TicketPack,date:string){
 return `<div class="shop-slip ticket-slip"><div><b>${o.name}</b><small>${date}</small></div>
  <b>${o.won?'0원':red+'−'+o.diamonds}</b><strong>${o.won?'베타 체험':'교환'}</strong></div>`
}

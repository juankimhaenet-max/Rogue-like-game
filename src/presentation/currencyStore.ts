import {mockEnabled} from '../application/growth'
import {cashPacks,priced,rewardFor} from '../application/betaShop'
import {purse,type Funds} from '../domain/shopPlan'
import {batch,offers} from '../domain/relics'
import type {Profile} from '../meta'
import {ticketIcon} from './relicTickets'
import './currencyStore.css'

type Pack=typeof cashPacks[number]
const num=(n:number)=>n.toLocaleString('ko-KR')
const kind=(pack:Pack)=>pack.gold?'gold':pack.blue?'blue':'red'
const amount=(pack:Pack)=>num(pack[kind(pack)])+(pack.gold?' G':'개')
const coins=`<g stroke="#391839" stroke-width="3" stroke-linejoin="round">
  ${[0,1,2,3].map(i=>`<g transform="translate(7 ${41-i*8})">
   <path d="M0 7V15C0 26 47 26 47 15V7" fill="#ed8120"/>
   <path d="M6 9v9m11-6v9m10-9v10" stroke="#ffd13d" stroke-width="4"/>
   <ellipse cx="23.5" cy="7" rx="23.5" ry="8" fill="#ffef6b"/>
   <ellipse cx="23.5" cy="7" rx="15" ry="4.8" fill="#ffae2c" stroke="#ed7926" stroke-width="1.7"/>
  </g>`).join('')}
  <g transform="rotate(12 59 46)">
   <ellipse cx="56" cy="47" rx="21" ry="22" fill="#dc7223"/>
   <ellipse cx="61" cy="46" rx="20" ry="22" fill="#ffdc38"/>
   <ellipse cx="61" cy="46" rx="15" ry="17" fill="#ff9720" stroke="#fff578"/>
   <path d="m64 31-14 17h9l-2 13 15-19h-9z" fill="#fff488" stroke="#d8791b" stroke-width="1.5"/>
  </g></g>`
function crystal(red:boolean){
 const [dark,base,light,flash]=red?['#aa1e54','#ff3459','#ff7d8e','#ffd0c4']:['#1547c5','#198fff','#42ddff','#cefaff']
 const gem=`<path d="M1 17 12 2H42L53 17 27 45Z" stroke="#0b0d2a" stroke-width="6" stroke-linejoin="round" fill="${dark}"/>
  <path d="M1 17 12 2H42L53 17Z" fill="${light}"/>
  <path d="M1 17 15 17 27 45Z" fill="${light}"/><path d="M15 17 39 17 27 45Z" fill="${base}"/>
  <path d="M39 17H53L27 45Z" fill="${dark}"/><path d="M12 2 15 17H1ZM27 2 39 17H15Z" fill="${flash}"/>
  <path d="M12 2H27L15 17ZM42 2 39 17H53Z" fill="${base}"/>
  <path d="M1 17H53M12 2H42" stroke="#fff" stroke-width="1.6" opacity=".75"/>
  <path d="M7 12 13 4H25L14 8Z" fill="white"/>`
 return `<g transform="translate(0 25) rotate(-23 15 12) scale(.7)">${gem}</g>
  <g transform="translate(43 9) rotate(23 24 15) scale(.81)">${gem}</g>
  <g transform="translate(20 23) rotate(-6 24 20)">${gem}</g>`
}
const art=(key:keyof Funds)=>`<svg class="cash-art" viewBox="0 0 94 78" aria-hidden="true">
 <ellipse cx="45" cy="65" rx="37" ry="7" fill="#040e25" opacity=".7"/>
 ${key==='gold'?coins:crystal(key==='red')}
 <g fill="#fffde5" stroke-width="1.7" stroke-linejoin="round" stroke="currentColor">
  <path d="M20 1 23 9 31 12 23 15 20 23 17 15 9 12 17 9Z"/>
  <path d="M78 38 80 44 86 46 80 48 78 54 76 48 70 46 76 44Z"/>
  <path d="m54 3 1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z"/>
 </g></svg>`

export function currencyStock(s:Profile){
 const balance=purse(s)
 const rows=cashPacks.map(v=>{
  const p={...v,gold:priced(s,v.id)!.gold}
  const key=kind(p)
  return `<div class="cash-row" data-money="${key}">${art(key)}
   <div><b>${p.name}</b><strong>${amount(p)}</strong><small>${p.gold?'수령 시 4시간 · ':''}보유 ${num(balance[key])}</small></div>
   <button class="primary" data-offer="${p.id}" aria-label="${p.name} ${amount(p)} 0원 구매" ${rewardFor(s,p.id)?'':'disabled'}>${mockEnabled()?'0원 구매':'준비 중'}</button>
  </div>`
 }).join('')
 const pack=offers.find(o=>o.diamonds&&o.tickets===batch)!
 return `<div class="cash-shop">
  <div class="cash-title"><h3>재화 충전</h3><button data-wallet>내 재화 보기 ›</button></div>
  ${rows}
  <button class="cash-tickets" data-tab="tickets">${ticketIcon}
   <span><b>${pack.name}</b><small>레드다이아 ${num(pack.diamonds)}개 ${mockEnabled()?'또는 0원':''}</small></span><i>›</i>
  </button>
  <p>${mockEnabled()?'로컬 게스트 무료 체험 · 계정 이전 불가':'실결제는 아직 열리지 않았어요.'}</p>
 </div>`
}

export function cashDelta(p:Pack,balance:Funds){
 const key=kind(p),before=balance[key]
 return `<div class="cash-delta"><span>구매 전<b>${num(before)}</b></span><i>→</i><span>구매 후<b>${num(before+p[key])}</b></span></div>`
}

export function cashCheckout(p:Pack,confirm:boolean,before:Funds,direct:boolean,returnLabel?:string){
 const title=confirm?'구매 확인':'구매 완료'
 const next=returnLabel?'':p.red?'<button class="primary" data-tab="tickets">유물 티켓 보기</button>':
  direct?'<button class="primary" data-tab="currency">다른 재화 보기</button>':''
 return `<div class="checkout cash-order" data-state="${confirm?'review':'earned'}" data-money="${kind(p)}" role="region" aria-label="${p.name} ${title}">
  <div class="order-body">
   <b class="cash-label">${title}</b>
   <div class="cash-emblem">${art(kind(p))}</div>
   <h3>${p.name} ${amount(p)}</h3>
   <small>${p.description}</small>
   ${cashDelta(p,before)}
  </div>
  <div class="order-actions"><div class="total">베타 무료 · 실결제 0원</div>
   <p>${confirm?'결제 수단을 등록하거나 비용을 지불할 필요가 없어요.':'구매한 재화를 보유 잔액에 더했어요.'}</p>
   ${confirm?'<button class="primary" data-confirm>0원 구매</button><button data-cancel>취소</button>':
     next+'<button '+(next?'':'class="primary"')+' data-cancel>'+(returnLabel??'확인')+'</button>'}
  </div></div>`
}

import type {Profile} from '../meta'
import {orderLimit,priced,type BetaReward} from '../application/betaShop'
import {ticketOffer,unfilled,refund} from '../domain/relics'
import {purse} from '../domain/shopPlan'
import {cashArt} from './currencyStore'
import {ticketIcon} from './relicTickets'
import './purchasePopup.css'

const num=(v:number)=>v.toLocaleString('ko-KR')
export const beforeOrder=(s:Profile)=>({...purse(s),tickets:s.relicTickets})
type Balance=ReturnType<typeof beforeOrder>

function details(order:BetaReward){
 const pack=ticketOffer(order.id)
 const key:keyof Balance=pack?'tickets':order.gold?'gold':order.blue?'blue':'red'
 return {key,name:pack?'유물 티켓':order.name,price:pack?.diamonds??0,
  unit:pack?'장':key==='gold'?' G':'개',amount:key==='tickets'?pack!.tickets*(order.quantity??1):order[key]}
}

function summary(order:BetaReward,count:number,before:Balance){
 const {key,name,price,amount,unit}=details(order)
 const total=count*amount
 const change=(label:string,initial:number,delta:number)=>`<div><span>${label}</span><b>${num(initial)} → <strong>${num(initial+delta)}</strong></b></div>`
 return `<div class="parcel-prize">
  <div class="parcel-art">${key==='tickets'?ticketIcon:cashArt(key)}</div>
  <div><span>${name}</span><strong data-credit ${num(total).length>9?'data-long':''}>+${num(total)}${unit}</strong></div>
 </div>
 <div class="parcel-balance ${key==='tickets'?'ticket-delta':'cash-delta'}">
  ${price?change('레드다이아',before.red,-price*count):''}
  ${change(key==='tickets'?'유물 티켓':'보유량',before[key],total)}
 </div>`
}

export function purchasePopup(order:BetaReward,receipt:Balance|undefined,direct:boolean,returnLabel?:string){
 const {key,name,price}=details(order)
 const ticket=key==='tickets',complete=!!receipt,n=order.quantity??1
 const title=complete?price?'교환 완료':'구매 완료':price?'티켓 교환':ticket?'티켓 구매':'재화 구매'
 const follow=ticket?'<button class="primary" data-to-draw>뽑기 가기</button>':
  returnLabel?'':key==='red'?'<button class="primary" data-tab="tickets">유물 티켓 보기</button>':
  direct?'<button class="primary" data-tab="currency">다른 재화 보기</button>':''
 const controls=`<div class="parcel-controls">
  <div class="parcel-caption"><b>수량 <small data-limit></small></b><span data-per-pack></span></div>
  <div class="parcel-step">
   <button data-adjust="-1" aria-label="한 묶음 빼기">−</button>
   <input id="bundle-count" type="text" inputmode="numeric" pattern="[0-9]*" enterkeyhint="done" autocomplete="off" data-quantity aria-label="구매 수량" value="1">
   <button data-adjust="1" aria-label="한 묶음 더하기">+</button>
  </div>
  <input class="parcel-range" type="range" min="1" max="1" step="1" value="1" aria-label="묶음 수 조절">
  <div class="parcel-jump">
   <button data-adjust="min">최소</button><button data-adjust="-10">−10</button>
   <button data-adjust="10">+10</button><button data-adjust="max">최대</button>
  </div>
 </div>`
 return `<div class="parcel-stage"><div class="checkout parcel ${ticket?'ticket-order':'cash-order'}" data-state="${complete?'earned':'review'}"
  data-money="${key}" role="dialog" aria-label="${name} ${title}" tabindex="-1">
  <div class="parcel-head"><b>${title}</b><span>${complete?n+'묶음':price?'레드다이아 사용':'실결제 0원'}</span></div>
  <div class="parcel-scroll">
   <div data-summary aria-live="polite">${receipt?summary(order,1,receipt):''}</div>
   ${complete?'':controls}
   <div class="parcel-info">${complete?price?num(price*n)+' 레드다이아를 사용했어요.':'무료 지급 완료 · 실결제 0원':
    ticket?'<button data-ticket-odds>유물 확률 정보 ›</button><span data-note></span>':
    key==='gold'?'한 묶음은 현재 로비 수입 4시간분이에요.':'베타 기간에는 비용이 청구되지 않아요.'}</div>
  </div>
  <div class="parcel-foot">
   <button data-cancel ${complete&&!follow?'class="primary"':''}>${complete?returnLabel??'확인':'취소'}</button>
   ${complete?follow:'<button class="primary" data-confirm></button>'}
  </div>
 </div></div>`
}

// Keep the actual input and confirmation node in place while idle income
// changes. An order is always checked again by redeem() before crediting.
export function bindPurchase(panel:HTMLElement,s:Profile,id:string){
 const root=panel.querySelector<HTMLElement>('.parcel')
 if(!root)return
 const cancel=root.querySelector<HTMLButtonElement>('[data-cancel]')!
 root.onkeydown=e=>{
  if(e.key==='Escape'){e.stopPropagation();cancel.click()}
 }
 root.focus({preventScroll:true})
 const input=root.querySelector<HTMLInputElement>('[data-quantity]')
 if(!input)return
 const slider=root.querySelector<HTMLInputElement>('.parcel-range')!
 const confirm=root.querySelector<HTMLButtonElement>('[data-confirm]')!
 const buttons=root.querySelectorAll<HTMLButtonElement>('[data-adjust]')
 const limit=root.querySelector<HTMLElement>('[data-limit]')!
 const perPack=root.querySelector<HTMLElement>('[data-per-pack]')!
 const sum=root.querySelector<HTMLElement>('[data-summary]')!
 const note=root.querySelector<HTMLElement>('[data-note]')
 const refresh=()=>{
  const max=orderLimit(s,id),unit=priced(s,id)!
  const n=Number(input.value),valid=Number.isSafeInteger(n)&&n>=1&&n<=max
  const pack=ticketOffer(id),cost=pack?.diamonds??0
  confirm.disabled=!valid
  confirm.textContent=!max?'보유 한도 확인':!valid?'수량을 확인하세요':cost?num(cost*n)+' 레드다이아 교환':'0원 구매'
  confirm.setAttribute('aria-label',valid?n+'묶음 '+confirm.textContent:confirm.textContent)
  input.setAttribute('aria-invalid',String(!valid))
  limit.textContent='최대 '+max+'묶음'
  const portion=details(unit)
  perPack.textContent='1묶음 · '+num(portion.amount)+portion.unit
  slider.max=String(max||1)
  slider.disabled=max<=1
  slider.value=String(valid?n:1)
  slider.style.setProperty('--filled',(max>1&&valid?(n-1)/(max-1)*100:0)+'%')
  buttons.forEach(b=>{
   const k=b.dataset.adjust!
   b.disabled=!max||(valid&&(k==='min'||+k<0?n===1:n===max))
  })
  sum.innerHTML=summary(unit,valid?n:0,beforeOrder(s))
  if(note&&pack)note.textContent=!unfilled(s)&&valid?'모두 완성 · 뽑으면 레드다이아 '+num(n*pack.tickets*refund)+'개만 지급':
   cost?'보유 레드다이아 차감':'레드다이아 차감 없음'
 }
 const set=(v:number)=>{
  input.value=String(Math.min(orderLimit(s,id),Math.max(1,v)))
  refresh()
 }
 buttons.forEach(b=>b.onclick=()=>{
  const k=b.dataset.adjust!
  set(k==='min'?1:k==='max'?orderLimit(s,id):(Number(input.value)||0)+Number(k))
 })
 input.onfocus=()=>input.select()
 input.oninput=()=>{
  const raw=input.value.trim()
  if(!/^[0-9]+$/.test(raw)){input.value='';refresh();return}
  if(Number(raw)>orderLimit(s,id))set(orderLimit(s,id))
  else {input.value=String(Number(raw));refresh()}
 }
 input.onkeydown=e=>{
  if(e.key==='Enter'){e.preventDefault();input.blur()}
  if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();set(Number(input.value)+(e.key==='ArrowUp'?1:-1))}
 }
 slider.oninput=()=>set(Number(slider.value))
 refresh()
 return {refresh,quantity:()=>Number(input.value)}
}

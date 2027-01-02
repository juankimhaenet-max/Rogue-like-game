import type {Away} from '../application/expedition'
import type {ClaimLog} from '../domain/growth'
import {amountLabel,compactAmount} from '../domain/amounts'
import {lobbyIcon,walletGem} from './lobbyArt'
import {partIcon} from './autoArt'
import {scrollMark} from './slotForge'
import {ticketIcon} from './relicTickets'
import {span} from './economySheet'
import {cue} from './audio'
import './awayReward.css'

const amount=(n:number)=>n.toLocaleString('ko-KR')
const brief=(v:number)=>v>=1e7?amountLabel(v):amount(v)
const crate='<i class="cache-crate" aria-hidden="true"></i>'
const star='<svg aria-hidden="true" viewBox="0 0 36 36"><path fill="#69edc3" stroke="#001738" stroke-width="2.5" stroke-linejoin="round" d="m18 2 5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2Z"/><path d="m18 7 2 8-11 1 7-2Z" fill="white"/></svg>'
const icons={gold:lobbyIcon('coins'),xp:star,blue:walletGem,red:walletGem,items:lobbyIcon('bag'),scrolls:scrollMark(4),parts:partIcon,tickets:ticketIcon}
const names={gold:'골드',xp:'경험치',blue:'다이아',red:'레드다이아',items:'장비',scrolls:'스크롤',parts:'무기 부품',tickets:'유물 티켓'}
function tile(id:keyof typeof icons,n:number){
 if(!n)return ''
 return '<li class="cache-'+id+'" aria-label="'+names[id]+' '+amount(n)+'"><i aria-hidden="true">'+icons[id]+'</i><div><small>'+names[id]+'</small><b>+'+brief(n)+'</b></div></li>'
}

export function cacheLink(log:ClaimLog,index:number,when=''){
 const a=log.away!
 return '<button type="button" data-cache-row="'+index+'" class="cache-link">'+crate+
  '<div><small>'+(when?when+' · 방치 보상':'최근 방치 보상')+'</small><b>'+span(a.actual)+' 자리 비움</b></div>'+
  '<strong>+'+compactAmount(log.gold)+' G</strong><em aria-hidden="true">›</em></button>'
}

// Display a paid receipt only. Never re-read the live balances or grant rewards here.
export function showCache(log:ClaimLog,gear?:()=>void){
 const a=log.away
 if(!a||document.querySelector('.cache-dialog[open]'))return
 const dialog=document.createElement('dialog'),full=a.actual>=a.capSeconds
 const over=Math.max(0,a.actual-a.capSeconds)
 const prizes=(['blue','red','items','scrolls','parts','tickets'] as const).map(k=>tile(k,log[k])).filter(Boolean)
 const awarded=span(a.seconds),actual=span(a.actual),cap=span(a.capSeconds)
 const study=a.study?'보스 분석 +'+a.study+'%':''
 const level=a.after>a.before?'Lv.'+a.before+' → Lv.'+a.after:''
 const today=[level,study].filter(Boolean).join('　　 ')
 const details=([['골드',log.gold],['경험치',a.xp]] as const).filter(([,v])=>v>=1e7)
 dialog.className='cache-dialog';dialog.id='cache-receipt'
 dialog.setAttribute('aria-labelledby','cache-title')
 dialog.innerHTML=`<div class="cache-hero">
  <div class="cache-welcome"><b>✓ 자동 지급 완료</b><h2 id="cache-title">방치 보상</h2><small>자리 비움　<strong>${actual}</strong></small></div>
  <div class="cache-light" aria-hidden="true">${crate}<i></i><i></i><i></i></div>
  <button type="button" data-hide aria-label="방치 보상 닫기">×</button>
 </div>
 <div class="cache-body">
  <div class="cache-time">
   <div><b>${lobbyIcon('clock')}보상 시간 <strong>${awarded}</strong></b><small>효율 ${a.rate}%</small></div>
   <div class="cache-meter" data-full="${full}" role="meter" aria-label="방치 시간" aria-valuemin="0" aria-valuemax="${a.capSeconds}" aria-valuenow="${Math.min(a.actual,a.capSeconds)}" aria-valuetext="${actual} 중 최대 ${cap}"><i style="width:${Math.min(100,100*a.actual/a.capSeconds)}%"></i></div>
   <p><span>${full?'최대 시간 도달':'방치 한도 '+cap}</span><span>${over?'초과 '+span(over)+' 제외':'방치 1시간당 '+brief(a.hourly)+' G'}</span></p>
  </div>
  <ul class="cache-major">${tile('gold',log.gold)}${tile('xp',a.xp)}</ul>
  ${today?'<div class="cache-gain">'+today+'</div>':''}
  ${prizes.length?'<ul class="cache-loot" data-count="'+prizes.length+'">'+prizes.join('')+'</ul>':''}
  ${details.map(([key,v])=>'<div class="cache-exact">'+key+' +'+amount(v)+'</div>').join('')}
  <small class="cache-note">${full?'최대 '+cap+'까지 적립 · ':''}구역 유지 · 수령 기록에 저장</small>
 </div>
 <div class="cache-actions">${gear&&log.items?'<button type="button" data-gear>'+lobbyIcon('bag')+'장비 가방</button>':''}<button data-hide class="cache-primary" type="button" autofocus>확인</button></div>`
 document.body.append(dialog)
 dialog.onclose=()=>dialog.remove()
 dialog.addEventListener('click',e=>{
  const button=(e.target as Element).closest('button')
  if(!dialog.open||!button)return
  dialog.close()
  if(button.hasAttribute('data-gear'))gear?.()
 })
 dialog.showModal()
}

// Short tab switches never interrupt a fight. A longer trip gets the same
// receipt that can be opened later from Earnings / History.
export function presentAway(panel:HTMLElement,receipt:Away,gear:()=>void){
 const {log,actual}=receipt
 panel.querySelector('.away-rewards')?.remove()
 if(actual<60)return
 if(actual>=900){
  showCache(log,gear)
  cue('collect',.38,.5)
  return
 }
 const note=document.createElement('div')
 note.className='away-rewards cache-toast'
 note.setAttribute('role','status')
 note.innerHTML='<button type="button" class="cache-more" aria-haspopup="dialog">'+crate+
  '<span><b>방치 보상　+'+compactAmount(log.gold)+' G</b><small>'+span(actual)+' 자리 비움 · 상세 보기 ›</small></span></button>'+
  '<button type="button" class="cache-x" aria-label="방치 보상 닫기">×</button>'
 note.querySelector('.cache-x')!.addEventListener('click',()=>note.remove())
 note.querySelector('.cache-more')!.addEventListener('click',()=>{note.remove();showCache(log,gear)})
 panel.querySelector('.city-run')?.append(note)
 window.setTimeout(()=>{if(!note.matches(':focus-within'))note.remove()},8500)
}

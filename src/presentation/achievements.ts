import {dayKey} from '../domain/growth'
import {rewardFrom} from './feedback'
import {dot} from './actionDots'
import {goals,groups} from '../domain/goals'
import type {Profile} from '../meta'
import {guardian} from './guardians'
import {sprite} from './monsters'
import {lobbyIcon} from './lobbyArt'
import {attachReport,menuHeader,payout} from './menuHeader'

import {destination,enough,need,purse,type Goal} from '../domain/shopPlan'
type Task=ReturnType<typeof goals>[number]
const medals=['#77e6ff','#52ffb3','#b493ff','#ffd752','#ff8da7','#ee9aff']
function taskArt(t:Task){
 if(t.id>=200)return lobbyIcon(t.id>=230?'cup':t.id>=220?'heart':'bolt')
 if(!t.group)return lobbyIcon((['cross','clock','bolt','cup'] as const)[t.id-10])
 if(t.group===1){
  if(t.id===2)return lobbyIcon('heart')
  if(t.id===3)return guardian(9,'body')
  return medal(lobbyIcon('clock'),t.id-20)
 }
 if(t.group===2)return t.target%30?lobbyIcon('map'):guardian(t.target/30-1,'body')
 if(t.group===3)return t.id<2?lobbyIcon(t.id?'bolt':'cross'):sprite(t.id-50,false,medals[t.id-50])
 return medal(lobbyIcon('bag'),t.id-60)
}
function medal(icon:string,i:number){
 const tint=medals[Math.min(medals.length-1,i)]
 return '<div class="goal-emblem" style="--award:'+tint+'">'+icon+'<small>'+(i+1)+'</small></div>'
}
const shortcut=(t:Task)=>t.id===10||t.group===2||t.id>=200?'로비로':t.id===13?'진행 중':'전투 시작'
function claimSummary(tasks:Task[]){
 if(!tasks.length)return '<strong>수령할 보상이 없어요</strong>'
 const sum=(key:'gold'|'blue'|'red'|'boxes')=>tasks.reduce((n,t)=>n+t[key],0)
 return '<strong>전체 탭 보상</strong><div class="pay-row">'+payout(sum('gold'),sum('blue'),sum('red'),sum('boxes'))+'</div>'
}
export function achievements(panel:HTMLElement,s:Profile,claim:(ids:number[]|'all')=>string,go:(way:'home'|'battle')=>void,g:Goal|undefined,back:(goal:Goal)=>void,report?:()=>void){
 panel.className='achievements rush-panel'
 let group=goals(s).find(t=>t.ready)?.group??0
 function mark(available:Task[]){
  const message='받을 업적 보상 있음'
  panel.querySelectorAll<HTMLElement>('nav button').forEach((button,i)=>dot(button,available.some(t=>t.group===i)&&message))
  dot(panel.querySelector<HTMLElement>('[data-all]')!,!!available.length&&message)
  panel.querySelectorAll<HTMLElement>('[data-claim]').forEach(b=>dot(b,available.some(t=>t.id===Number(b.dataset.claim))&&message))
 }
 const render=(message='',offset=0)=>{
  panel.dataset.goalDay=dayKey()
  const all=goals(s),available=all.filter(t=>t.ready)
  const rows=all.filter(t=>t.group===group).sort((a,b)=>Number(b.ready)-Number(a.ready)||Number(a.paid)-Number(b.paid))
  panel.innerHTML=`<article>
   ${menuHeader('goals','업적','영구 업적 '+all.filter(t=>t.group&&t.paid).length+' / '+all.filter(t=>t.group).length,s)}
   <nav>${groups.map((name,i)=>'<button aria-pressed="'+(i===group)+'">' +name+'</button>').join('')}</nav>
   <div class="goal-overview"><div><b>${group?groups[group]+' 업적':'오늘의 임무'} <span>${rows.filter(t=>t.paid||t.ready).length} / ${rows.length}</span></b>
   <small>${['매일 자정에 초기화','전투 시간과 보스 처치','환생해도 최고 기록 유지','전투 기록은 정산 후 반영','합성해도 발견 기록 유지'][group]}</small></div>
   <progress max="${rows.length}" value="${rows.filter(t=>t.paid||t.ready).length}" aria-label="${groups[group]} 달성"></progress></div>
   ${g?'<button class="fund-back" data-go-back>'+g.title+' · '+(enough(need(g,purse(s)))?'준비 완료':destination(g))+' 돌아가기 ›</button>':''}
   <div class="goal-list">${rows.map(t=>`<div class="goal-row ${t.ready?'available':t.paid?'collected':''}">
   <div class="goal-picture" aria-hidden="true">${taskArt(t)}</div><div class="goal-work"><b>${t.name}</b>
   <div class="goal-data"><progress aria-label="${t.name}" max="${t.target}" value="${t.value}"></progress> ${t.value.toLocaleString('ko-KR')} / ${t.target.toLocaleString('ko-KR')}</div>
   <div class="pay-row">${payout(t.gold,t.blue,t.red,t.boxes)}</div></div><button data-claim="${t.id}" ${t.ready?'class="primary"':t.paid||t.id===13?'disabled':'class="goal-go"'}>${t.paid?'수령 완료':t.ready?'받기':shortcut(t)}</button></div>`).join('')}</div>
   <div role="status"></div></article>
   <div class="claim-tray"><div class="claim-summary">${claimSummary(available)}</div>
   <button class="primary" data-all ${available.length?'':'disabled'}>모두 받기 · ${available.length}</button></div>`
  attachReport(panel,report)
  mark(available)
  const list=panel.querySelector('.goal-list')!
  list.scrollTop=offset
  if(g)panel.querySelector<HTMLButtonElement>('[data-go-back]')!.onclick=()=>back(g)
  panel.querySelector('[role=status]')!.textContent=message
  panel.querySelectorAll('nav button').forEach((b,i)=>b.addEventListener('click',()=>{group=i;render()}))
  panel.querySelectorAll<HTMLButtonElement>('[data-claim],[data-all]').forEach(b=>b.onclick=()=>{
   const scroll=list.scrollTop
   const ids=b.dataset.claim?[Number(b.dataset.claim)]:'all'
   if(ids!=='all'){
    const t=goals(s).find(t=>t.id===ids[0])
    if(!t||t.paid)return
    if(!t.ready){
     if(t.id!==13)go(shortcut(t)==='로비로'?'home':'battle')
     return
    }
   }
   const showGain=rewardFrom(b,s)
   render(claim(ids),scroll)
   showGain(ids==='all'?'업적 일괄 수령!':'업적 달성!',ids==='all')
  })
 }
 render()
 // Keep a row under the player's finger even if another achievement becomes ready.
 let state=''
 return (all:Task[])=>{
  const key=[group,s.goals.total,s.run.best,s.seen.length].join('/')
  if(key===state)return
  state=key
  const ready=all.filter(t=>t.ready),rows=all.filter(t=>t.group===group)
  const collect=panel.querySelector<HTMLButtonElement>('[data-all]')!
  collect.disabled=!ready.length
  collect.textContent='모두 받기 · '+ready.length
  const done=rows.filter(t=>t.paid||t.ready).length
  panel.querySelector('.goal-overview span')!.textContent=done+' / '+rows.length
  panel.querySelector('progress')!.value=done
  panel.querySelector('.claim-summary')!.innerHTML=claimSummary(ready)
  mark(ready)
  for(const task of rows){
   const b=panel.querySelector<HTMLButtonElement>('[data-claim="'+task.id+'"]')!
   const row=b.closest('.goal-row')!,bar=row.querySelector('progress')!
   if(bar.value!==task.value){
    bar.value=task.value
    bar.nextSibling!.textContent=' '+task.value.toLocaleString('ko-KR')+' / '+task.target.toLocaleString('ko-KR')
   }
   if(task.ready&&!row.classList.contains('available')){b.disabled=false;b.className='primary';b.textContent='받기';row.classList.add('available')}
  }
 }
}

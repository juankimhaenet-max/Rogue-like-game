import {goals,groups} from '../domain/goals'
import type {Profile} from '../meta'
import {lobbyIcon} from './lobbyArt'
import {menuHeader,payout} from './menuHeader'

type Task=ReturnType<typeof goals>[number]
function taskArt(t:Task){
 const kind=t.group===0?(['cross','clock','bolt','cup'] as const)[t.id-10]:t.group===1?'clock':t.group===2?'map':t.group===3?'cross':'bag'
 return lobbyIcon(t.paid?'cup':kind)
}
export function achievements(panel:HTMLElement,s:Profile,claim:(ids:number[])=>string){
 panel.className='achievements rush-panel'
 let group=goals(s).find(t=>t.ready)?.group??0
 const render=(message='',offset=0)=>{
  panel.dataset.goalDay=new Date().toDateString()
  const all=goals(s),available=all.filter(t=>t.ready)
  const rows=all.filter(t=>t.group===group).sort((a,b)=>Number(b.ready)-Number(a.ready)||Number(a.paid)-Number(b.paid))
  panel.innerHTML=`<article>
   ${menuHeader('goals','업적','영구 업적 '+all.filter(t=>t.group&&t.paid).length+' / '+all.filter(t=>t.group).length,s)}
   <nav>${groups.map((name,i)=>'<button aria-pressed="'+(i===group)+'">'+name+(available.some(t=>t.group===i)?'<i></i>':'')+'</button>').join('')}</nav>
   <div class="goal-overview"><div><b>${group?groups[group]+' 업적':'오늘의 임무'} <span>${rows.filter(t=>t.paid||t.ready).length} / ${rows.length}</span></b>
   <small>${['매일 자정에 초기화','출격 시간과 보스 처치','환생해도 최고 기록 유지','출격 기록은 정산 후 반영','합성해도 발견 기록 유지'][group]}</small></div>
   <button class="primary" data-all ${available.length?'':'disabled'}>모두 받기 · ${available.length}</button></div>
   <div class="goal-list">${rows.map(t=>`<div class="goal-row ${t.ready?'available':t.paid?'collected':''}">
   <div class="goal-picture">${taskArt(t)}</div><div class="goal-work"><b>${t.name}</b>
   <div class="goal-data"><progress aria-label="${t.name}" max="${t.target}" value="${t.value}"></progress> ${t.value.toLocaleString('ko-KR')} / ${t.target.toLocaleString('ko-KR')}</div>
   <div class="pay-row">${payout(t.gold,t.blue,t.red,t.boxes)}</div></div><button data-claim="${t.id}" ${t.ready?'class="primary"':'disabled'}>${t.paid?'수령 완료':t.ready?'받기':'진행 중'}</button></div>`).join('')}</div>
   <div role="status"></div></article>`
  const list=panel.querySelector('.goal-list')!
  list.scrollTop=offset
  panel.querySelector('[role=status]')!.textContent=message
  panel.querySelectorAll('nav button').forEach((b,i)=>b.addEventListener('click',()=>{group=i;render()}))
  panel.querySelectorAll<HTMLButtonElement>('[data-claim],[data-all]').forEach(b=>b.onclick=()=>{
   const scroll=list.scrollTop
   const ids=b.dataset.claim?[Number(b.dataset.claim)]:available.map(t=>t.id)
   render(claim(ids),scroll)
  })
 }
 render()
}

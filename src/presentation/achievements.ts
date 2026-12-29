import {goals,groups} from '../domain/goals'
import type {Profile} from '../meta'
import {dockIcon} from './dock'

type Task=ReturnType<typeof goals>[number]
function reward(t:Task){
 return [t.gold?t.gold+' G':'',t.blue?'다이아 '+t.blue:'',t.red?'레드다이아 '+t.red:'',t.boxes?'상자 '+t.boxes:''].filter(Boolean).join(' · ')
}
export function achievements(panel:HTMLElement,s:Profile,claim:(ids:number[])=>string){
 panel.className='achievements'
 let group=goals(s).find(t=>t.ready)?.group??0
 const render=(message='',offset=0)=>{
  panel.dataset.goalDay=new Date().toDateString()
  const all=goals(s),available=all.filter(t=>t.ready)
  const rows=all.filter(t=>t.group===group).sort((a,b)=>Number(b.ready)-Number(a.ready)||Number(a.paid)-Number(b.paid))
  panel.innerHTML=`<article>
   <div class="goal-head">${dockIcon(1,false)}<div>업적<small>영구 업적 ${all.filter(t=>t.group&&t.paid).length} / ${all.filter(t=>t.group).length} 수령</small></div>
   <button class="primary" data-all ${available.length?'':'disabled'}>모두 받기 · ${available.length}</button></div>
   <div class="goal-funds">${s.gold.toLocaleString('ko-KR')} G　다이아 ${s.alloy}　레드다이아 ${s.core}</div>
   <nav>${groups.map((name,i)=>'<button aria-pressed="'+(i===group)+'">'+name+(available.some(t=>t.group===i)?'<i></i>':'')+'</button>').join('')}</nav>
   <div class="goal-caption">${['매일 자정 초기화 · 출격 기록은 정산 시 반영','출격 시간과 최종 보스 승리 기록','최고 돌파 구역 기준 · 환생해도 유지','자동 전투와 출격 합산 · 출격은 정산 시 반영','한 번이라도 획득한 장비 · 합성해도 유지'][group]}</div>
   <div class="goal-list">${rows.map(t=>`<div class="goal-row ${t.ready?'available':''}"><div><b>${t.name}</b>
   <div><progress max="${t.target}" value="${t.value}"></progress> ${t.value.toLocaleString('ko-KR')} / ${t.target.toLocaleString('ko-KR')}</div>
   <small>${reward(t)}</small></div><button data-claim="${t.id}" ${t.ready?'class="primary"':'disabled'}>${t.paid?'수령 완료':t.ready?'받기':'진행 중'}</button></div>`).join('')}</div>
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

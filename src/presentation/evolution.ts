import {ability} from '../ability'
import type {Profile} from '../meta'
import type {Game} from '../game'
import {fieldSkills,allCombos} from '../domain/arsenal'
import {found,pinned,needs,nearFinish,pin} from '../domain/evolutionGoals'
import './evolution.css'

// One emblem per result. The material icons stay unchanged so a player can spot them in the draft.
const marks=[
 'M18 32C6 28 13 21 12 16L19 21L23 8Q41 24 30 32L24 23Z',
 'M11 24H37M17 13L31 35M17 35L31 13M14 19L19 24L14 29M34 19L29 24L34 29',
 'M14 24Q9 15 15 13Q22 11 21 22L17 27ZM17 30L21 28M26 20L33 21Q38 29 32 32L26 29ZM28 16L32 15',
 'M10 18H30V13L38 23L30 33V28H10L15 23Z',
 'M24 36Q12 32 12 17L24 12L36 17Q36 32 24 36ZM24 27L19 22M24 27L29 22',
 'M9 16L22 20L29 12L26 23L39 20L28 30L20 34L22 27L16 24Z',
 'M11 15H23L32 10V20L23 18H11ZM14 28H26L35 23V33L26 31H14Z',
 'M10 24L22 12V19H28Q38 19 36 34Q32 27 23 28V34Z',
 'M13 19A12 12 0 1 1 25 36Q13 34 20 24T30 17M16 18L21 10M13 12L23 17',
 'M24 9L28 19L39 17L31 26L36 37L24 31L13 37L16 25L9 18L19 19Z',
 'M11 27L31 12L36 18L17 32L11 33ZM25 33H36',
 'M10 24A14 6 0 1 0 38 24A14 6 0 1 0 10 24M16 17L31 33M26 12L32 17',
 'M20 11H28V19H36V28H28V36H20V28H12V19H20Z',
 'M13 19A12 12 0 1 1 14 31M10 12L12 22L22 19M24 18V28L30 31',
 'M12 28V19L24 17L32 11V33L24 27H20L22 35H17L15 28Z',
 'M23 12H12V36H23M19 24H37L29 16M37 24L29 32',
 'M14 14H34V26H12L19 19M12 26L19 33',
 'M24 9Q11 23 13 28Q17 39 26 31L24 23L32 28Q36 24 24 9Z',
 'M11 32L24 11L37 32Z M17 24H32M24 11V32',
 'M10 20H15L23 13V35L15 28H10ZM29 20L37 28M29 28L37 20',
 'M20 30A5 4 0 1 1 19 28L20 15L33 12V27A5 4 0 1 1 32 25M20 21L33 18',
 'M29 9L13 26H23L19 38L36 19H26Z',
 'M13 16H35M20 12H28M16 20L18 34H30L32 20M24 21V30',
 'M13 18V13H35V22M35 28V35H13V26M10 24H19L23 18L26 28L30 24H38',
 'M13 15H35L31 35H17ZM22 24L31 10M16 23H32',
 'M9 18H16M11 24H19M14 30H20L25 15Q36 14 36 24V33L31 30L28 34L22 31',
 'M10 30L30 11L32 26L20 35L23 24ZM34 28L37 32L31 36'
]
export function emblem(id:number){
 const hue=(29+id*107)%360
 return `<svg aria-hidden="true" class="combo-emblem ability" viewBox="0 0 48 48">
 <rect x="2" y="2" width="44" height="44" rx="12" fill="hsl(${hue},68%,32%)" stroke="#ffe284" stroke-width="3"/>
 <path fill="hsl(${hue},86%,53%)" d="M6 27V13Q6 6 13 6H35Q42 6 42 13V20L26 36Z"/>
 <path d="${marks[id]}" stroke-linecap="round" stroke-linejoin="round" stroke-width="3.4" fill="none" stroke="#fffce6"/>
 <path fill="#ffea76" d="M40 1L42 7L48 9L42 11L40 17L38 11L32 9L38 7Z"/></svg>`
}
export function fusionArt(id:number){
 const c=allCombos[id]
 return `<span class="combo-link">${ability(c.a+12)}<i>+</i>${ability(c.b+12)}<i>›</i>${emblem(id)}</span>`
}
export function goalStrip(g:Game,draft=false){
 const s=g.circuit.profile,id=pinned(s,g.hero)
 if(id<0||g.circuit.evo.has(id))return ''
 const parts=needs(id,g.circuit.rank)
 return `<div class="combo-goal${draft?' compact':''}">${emblem(id)}<div><b>목표 · ${allCombos[id].name}</b>
 <span>${parts.map(p=>'<em class="'+(p.left?'':'done')+'">'+fieldSkills[p.skill].name+' '+(p.left?p.current+'/'+p.level:'✓')+'</em>').join(' + ')}</span></div></div>`
}
export function targetCard(g:Game,id:number){
 const goal=pinned(g.circuit.profile,g.hero)
 return goal>=0&&!g.circuit.evo.has(goal)&&needs(goal,g.circuit.rank).some(p=>p.left&&p.skill===id)?goal:-1
}
export function debriefPin(g:Game){
 const s=g.circuit.profile,id=nearFinish(s,g.hero,g.circuit.rank,g.circuit.evo)
 if(id<0)return ''
 const next=needs(id,g.circuit.rank).find(p=>p.left)!
 const info=fieldSkills[next.skill].name+(next.level>1?' Lv.'+next.level:' 한 번')
 return `<div class="after-combo">${emblem(id)}<div><b>${allCombos[id].name} · 한 장 차이</b><span>${info}이면 완성</span></div>${pinButton(s,id)}</div>`
}
export function pinButton(s:Profile,id:number){
 const marked=pinned(s)===id
 return `<button class="pin-combo" type="button" data-pin="${id}" aria-pressed="${marked}" aria-label="${allCombos[id].name} ${marked?'목표 해제':'목표 고정'}">${marked?'고정 해제':'목표 고정'}</button>`
}
export function bindPins(root:HTMLElement,s:Profile,save:()=>void){
 for(const el of root.querySelectorAll<HTMLButtonElement>('[data-pin]')){
  const id=Number(el.dataset.pin)
  el.onclick=()=>{
   if(!pin(s,id))return
   save()
   refresh()
  }
 }
 function refresh(){
  const goal=pinned(s)
  for(const el of root.querySelectorAll<HTMLButtonElement>('[data-pin]')){
   const id=Number(el.dataset.pin),active=goal===id
   el.setAttribute('aria-pressed',String(active))
   el.setAttribute('aria-label',allCombos[id].name+(active?' 목표 해제':' 목표 고정'))
   el.textContent=active?'고정 해제':'목표 고정'
  }
  const status=root.querySelector<HTMLElement>('.pinned-summary')
  if(status)status.textContent=goal<0?'목표 없음 · 대원마다 하나씩 고정 가능':'다음 전투 목표 · '+allCombos[goal].name
 }
 refresh()
}
export const discoveryLabel=(s:Profile,id:number)=>found(s,id)?'발견 완료':'미발견'

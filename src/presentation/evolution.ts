import {ability,kitIcon} from '../ability'
import type {Profile} from '../meta'
import type {Game} from '../game'
import {fieldSkills,allCombos,items,isWeapon,skillOffset,routeIngredient} from '../domain/arsenal'
import {found,pinned,needs,nearFinish,pin} from '../domain/evolutionGoals'
import './evolution.css'

import {evolvedMark as emblem,skillColor} from './skillMarks'
export {emblem}

export function fusionArt(id:number){
 const c=allCombos[id]
 return `<span class="combo-link">${ability(c.a+12)}<i>+</i>${ability(c.b+12)}<i>›</i>${emblem(id)}</span>`
}
// The preview uses the same level check as Build.take. One shared ingredient
// can activate multiple recipes. Keep the chosen goal visible among equals.
export function draftRecipe(g:Game,id:number){
 const i=id-skillOffset
 if(i<0){
  if(!isWeapon(id))return
  const recipe=g.recipe(id)
  const other=routeIngredient(recipe),owned=g.levels[other]>0
  const ready=owned&&g.levels[id]+1===items[id].max
  return {
   badge:ready?g.links.cores?'즉시 진화':'코어 대기':'',
   html:`<em class="fusion-line gear" data-ready="${ready}">${kitIcon(other)}<span>${owned?'✓ ':''}${items[other].name}</span>
    <i>›</i>${kitIcon(id,true)}<span>${recipe.name}</span><small> 외 ${5+[g.hero,...g.activeSkills].filter(w=>w!==id).length}종</small></em>`
  }
 }
 const circuit=g.circuit,goal=pinned(circuit.profile,g.hero)
 const paths=circuit.pairings(i)
 const link=paths.find(p=>p.index===goal&&p.ready===paths[0].ready)??paths[0]
 if(!link)return
 const {index,other,ready,a,rank,name}=link
 const need=other===a?rank:1,owned=circuit.rank[other]>=need
 const me=a===i&&circuit.rank[i]+1<rank?'Lv.'+rank+' + ':''
 const extra=paths.filter(p=>p.ready).length-1
 const badge=ready?(extra>0?(extra+1)+'종 진화':'지금 진화'):''
 const more=extra>0?' 외 '+extra+'종':''
 return {badge,html:`<em class="fusion-line" data-pair="${index}" data-ready="${ready}" style="--link:${skillColor(a)}">
  ${me?'<span>'+me+'</span>':''}${ability(other+12)}<span>${owned?'✓ ':''}${fieldSkills[other].name}${need>1?' Lv.'+need:''}</span>
  <i>›</i>${emblem(index)}<span>${name}${more}</span></em>`+
  (ready?'<small class="fusion-result">'+link.effect+'</small>':'')}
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

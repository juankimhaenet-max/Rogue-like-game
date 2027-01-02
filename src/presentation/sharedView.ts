import type {Profile} from '../meta'
import {allCombos,comboRank,commonRecipe,fieldSkills} from '../domain/arsenal'
import {commonGrades as bands,commonCard,commonFieldLabel,commonPool,commonOwned,commonSkills} from '../domain/sharedSkills'
import {newBadge,skillFrame} from './skillBadges'
import {skillMark} from './skillMarks'
import {lockIcon} from './autoArt'
import './sharedSkills.css'

// A neutral pack on the confirmation screen, never a preview of a specific drop.
export const commonDeck=`<svg aria-hidden="true" viewBox="0 0 80 80">
 <g stroke="#091635" stroke-width="3.5" stroke-linejoin="round">
  <rect transform="rotate(-18 37 42)" x="13" y="12" width="43" height="57" rx="8" fill="#588fe2"/>
  <rect transform="rotate(16 46 42)" x="25" y="11" width="43" height="57" rx="8" fill="#ae71e7"/>
  <rect x="19" y="10" width="43" height="60" rx="8" fill="#64f8ec"/>
  <rect x="24" y="15" width="33" height="49" rx="5" fill="#1356a4" stroke-width="2"/>
  <path fill="#225098" stroke="none" d="M26 47 55 26v34q0 2-3 2H29q-3 0-3-4Z"/>
  <path d="M39 21 27 44h11l-3 15 20-24H43l6-14Z" fill="#ffcc43" stroke-width="2.8"/>
 </g>
 <path d="M40 23 31 40h4l9-17M56 8l3-7 2 7 7 2-7 2-2 7-3-7-6-2ZM9 54l2-5 2 5 5 2-5 2-2 6-2-6-5-2Z" fill="white"/>
</svg>`
export const commonIcon=(id:number)=>skillMark(commonCard(id))
export const commonTier=(id:number)=>bands.indexOf(commonSkills[id].tier)
export const commonOrder=commonSkills.map((_,id)=>id).sort((a,b)=>commonTier(a)-commonTier(b))
export const commonCount=(s:Profile)=>s.draws.shared.filter(Boolean).length+' / '+commonSkills.length
export const sharedState=(s:Profile,id:number)=>commonOwned(s,id)?'해금 완료':'미보유'
export function commonGrid(s:Profile,selected?:number){
 const book=selected!==undefined,pool=commonPool(s),grade=book?commonTier(selected):-1
 const nav=book?'<div class="common-bands" role="group" aria-label="공용 스킬 등급">'+bands.map((tier,i)=>{
  const group=commonOrder.filter(k=>commonTier(k)===i)
  const owned=group.filter(id=>commonOwned(s,id))
  const fresh=owned.filter(k=>s.draws.unread.shared.includes(k))
  const notice=fresh.length?'data-notice="새 스킬 '+fresh.length+'종" aria-description="새 스킬 '+fresh.length+'종"':''
  return '<button style="'+skillFrame(commonSkills[group[0]].rarity)+'" '+notice+' data-grade="'+tier+'" data-band="'+(owned[0]??group[0])+'" aria-pressed="'+(i===grade)+'"><b>'+tier+'</b><span>'+owned.length+'/'+group.length+'</span></button>'
 }).join('')+'</div>':''
 return nav+'<div class="shared-grid" role="group" aria-label="공용 스킬 목록">'+commonOrder.filter(id=>!book||commonTier(id)===grade).map(id=>{
  const m=commonSkills[id],held=commonOwned(s,id),current=sharedState(s,id),chance=pool.percent(id)
  const fresh=s.draws.unread.shared.includes(id)
  return `<button type="button" style="--signal:${m.color};${skillFrame(m.rarity)}" data-grade="${m.tier}" data-held="${held}"
   ${book?'data-common="'+id+'" aria-pressed="'+(id===selected)+'"':'data-info="'+id+'" aria-haspopup="dialog"'}
   aria-label="${m.tier} ${m.name}, ${current}${fresh?', NEW':''}${book||held?'':', 확률 '+chance+'%'}">
    <span class="signal-art">${commonIcon(id)}</span>${book?'':'<em>'+m.tier+'</em>'}
    ${book&&!held?'<i>'+lockIcon+'</i>':''}
    <b>${m.name}</b><small>${fresh?newBadge:book||held?current:'<strong>'+chance+'%</strong>'}</small></button>`
 }).join('')+'</div>'
}

export function commonFacts(id:number,selected?:number){
 const book=selected!==undefined
 const ranks=[1,2,3].map(lv=>'<div><b>Lv.'+lv+'</b><span>'+commonFieldLabel(id,lv)+'</span></div>').join('')
 const choices=[0,1,2].map(branch=>{
  const index=commonRecipe(id,branch),c=allCombos[index]
  const text='Lv.'+comboRank(index)+' + '+fieldSkills[c.b].name
  const pair=skillMark(c.b)+'<span><small>'+text+'</small><b>'+c.name+'</b></span>'
  return book?'<button type="button" data-branch="'+branch+'" aria-pressed="'+(branch===selected)+'" aria-label="'+text+' 조합 · '+c.name+' 미리보기">'+pair+'</button>':
   '<div class="common-pair"><strong>'+skillMark(c.b)+' '+text+' <i>→</i> '+c.name+'</strong><small>'+c.effect+'</small></div>'
 }).join('')
 const grid=book?'<div class="branch-options" role="group" aria-label="진화 조합">'+choices+'</div><div class="branch-fx" role="status">'+allCombos[commonRecipe(id,selected)].effect+'</div>':choices
 return (book?grid:'')+'<div class="common-ranks">'+ranks+'</div>'+(book?'':grid)
}

import {gear,sets,slots,colors,grades,type Profile,type Gear} from '../meta'
import {gearArt} from '../gearArt'
import {gearRanks,setMark} from './gearMarks'
import {openDetail} from './dock'
import {stationArt} from './tuningArt'
import './fusionTargets.css'

// C is the starting quality. Every model can be a fusion result from R to Eternal.
const targetGrades=gearRanks.map((_,r)=>r).slice(1).reverse()
const models=gear.slice().sort((a,b)=>a.slot-b.slot||a.set-b.set||a.id-b.id)
export function targetStrip(goals:number[],best:(Gear|undefined)[],ranks:number[],mode:'pick'|'edit'|'review',part=-1){
 return goals.map((id,i)=>{
  const item=gear[id],owned=best[i],rank=ranks[i],met=!!owned&&owned.rank>=rank
  const state=owned?gearRanks[owned.rank]:'미보유'
  const text=slots[i]+' '+(item?item.name+' · '+state+' · 목표 '+grades[rank]:'미선택')
  const tag=mode==='review'?'div':'button'
  const action=mode==='pick'?'data-jump="'+i+'" aria-pressed="'+(i===part)+'"':mode==='edit'?'data-edit-part="'+i+'"':''
  return `<${tag} class="target-slot${met?' met':''}" ${action} title="${text}" aria-label="${text}" style="--ink:${item?colors[rank]:'#9f9ccf'}">
   ${item?gearArt(id)+'<em>'+gearRanks[rank]+'</em>':'<i aria-hidden="true">＋</i>'}<small>${mode==='pick'||!item?slots[i]:state}</small></${tag}>`
 }).join('')
}

// Use catalog entries, never inventory rows, so an empty bag has the same choices.
// Changing the view or dismissing the dialog leaves the persisted goals untouched.
export function pickFusionTargets(s:Profile,current:number[],limits:number[],initialPart:number,apply:(ids:number[],ranks:number[])=>void){
 const box=document.createElement('dialog')
 box.className='smithy target-dialog'
 box.dataset.station='fusion'
 box.setAttribute('aria-label','목표 장비 설정')
 const draft=current.slice()
 let part=initialPart
 const ranks=limits.slice(),owned=new Map<number,Gear>(),stock=grades.map(()=>new Set<number>())
 for(const g of s.bag){
  stock[g.rank].add(g.id)
  const before=owned.get(g.id)
  if(!before||before.rank<g.rank)owned.set(g.id,g)
 }
 box.innerHTML=`<div class="smith-top">${stationArt.fusion}<b>목표 장비 설정</b><button data-close aria-label="닫기">×</button></div>
  <div class="target-strip" aria-label="부위 선택"></div>
  <div class="picker-note"><button data-all-parts>전체 부위</button><b></b><span>미보유 포함 · 높은 등급순</span></div>
  <div class="model-list"></div>
  <div class="picker-actions"><button data-cancel>취소</button><button data-apply></button></div>`
 const list=box.querySelector<HTMLElement>('.model-list')!
 const summary=box.querySelector<HTMLElement>('.target-strip')!
 const submit=box.querySelector<HTMLButtonElement>('[data-apply]')!
 const all=box.querySelector<HTMLButtonElement>('[data-all-parts]')!
 function update(){
  summary.innerHTML=targetStrip(draft,draft.map(id=>owned.get(id)),ranks,'pick',part)
  list.querySelectorAll('[aria-pressed=true]').forEach(b=>b.setAttribute('aria-pressed','false'))
  draft.forEach((id,i)=>{
   if(id>=0)list.querySelector('[data-model="'+id+'"][data-grade="'+ranks[i]+'"]')?.setAttribute('aria-pressed','true')
  })
  const n=draft.filter(id=>id>=0).length
  const canClear=current.some(id=>id>=0)
  submit.disabled=!n&&!canClear
  submit.textContent=n?n+'부위 목표 적용':canClear?'목표 비우기':'장비를 선택하세요'
 }
 function render(){
  const visible=part<0?models:models.filter(d=>d.slot===part)
  all.setAttribute('aria-pressed',String(part<0))
  box.querySelector('.picker-note b')!.textContent=(part<0?'':slots[part]+' ')+visible.length+'종'
  list.innerHTML=targetGrades.map(r=>{
   const count=visible.filter(d=>stock[r].has(d.id)).length
   return `<div class="model-group" data-tier="${r}" style="--ink:${colors[r]}">
    <div class="model-header"><b>${gearRanks[r]} · ${grades[r]}</b><span>보유 ${count} / ${visible.length}</span></div>
    <div class="model-grid">${visible.map(d=>{
     const has=stock[r].has(d.id),state=has?'보유':'미보유'
     return `<button data-model="${d.id}" data-grade="${r}" aria-pressed="false"
       aria-label="${slots[d.slot]} ${d.name} · ${sets[d.set].name} · ${grades[r]} · ${state}">
       <div class="model-art" data-owned="${has}">${gearArt(d.id)}${setMark(d.set)}<small>${state}</small></div>
       <b>${d.name}</b></button>`
    }).join('')}</div>
   </div>`
  }).join('')
  list.scrollTop=0
  update()
 }
 box.onclick=e=>{
  const b=(e.target as Element).closest('button')
  if(!b||!box.open)return
  const d=b.dataset
  if('close' in d||'cancel' in d){box.close();return}
  if('apply' in d){box.close();apply(draft.slice(),ranks.slice());return}
  if('allParts' in d||d.jump!==undefined){
   part=Number(d.jump??-1)
   render();return
  }
  if(d.model!==undefined){
   const id=Number(d.model),i=gear[id].slot,r=Number(d.grade)
   draft[i]=draft[i]===id&&ranks[i]===r?-1:id
   ranks[i]=draft[i]===-1?targetGrades[0]:r
   update()
  }
 }
 box.onclose=()=>box.remove()
 render();document.body.append(box);openDetail(box)
}

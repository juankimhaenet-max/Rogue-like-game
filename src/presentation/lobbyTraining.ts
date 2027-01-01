import {bonus,quote,recommendedTraining,training,statCap,trainingOrder,tacticsOrder,unlockAt} from '../domain/training'
import type {Profile} from '../meta'
import {upgradeIcon} from './lobbyArt'
import {lobbyReadout} from './lobbyReadout'
import {trainingSheet} from './trainingSheet'
import {restorationReady} from '../application/restoration'
import {trainingInput} from './trainingInput'

import {compactAmount as fmt} from '../domain/amounts'
const effect=(i:number,lv:number)=>'+'+Number(bonus(i,lv).toFixed(2))+training[i].unit
const scrollCue=(el:HTMLElement)=>{
 const range=el.scrollHeight-el.clientHeight
 el.classList.toggle('more-upgrades',range-el.scrollTop>2)
 el.classList.toggle('past-upgrades',el.scrollTop>2)
}
const bounds=new ResizeObserver(items=>items.forEach(item=>scrollCue(item.target as HTMLElement)))
type Buy=(i?:number,count?:number,held?:boolean)=>void

export function lobbyTraining(host:HTMLElement,s:Profile,buy:Buy,open:(tab:number)=>void){
 const consolePanel=document.createElement('div')
 consolePanel.className='rush-console'
 const readout=lobbyReadout(consolePanel,s,tab=>tab>=10?trainingSheet(s,tab-10,buy):open(tab))
 const list=document.createElement('div')
 list.className='training'
 list.setAttribute('aria-label','로비 강화')
 list.setAttribute('role','group')
 list.innerHTML=`<div class="training-modes">
  <b>로비 강화<i class="scroll-cue" aria-hidden="true"></i></b>
  <button class="tactic-page" aria-pressed="false">전술 ›</button>
  <button class="train-all" aria-label="추천 강화"><strong>추천 강화</strong><small></small></button>
 </div>`
 const all=list.querySelector<HTMLButtonElement>('.train-all')!
 all.onclick=()=>restorationReady(s)?open(4):buy()
 const bind=trainingInput(s,buy)
 const toggle=list.querySelector<HTMLButtonElement>('.tactic-page')!
 const rows=[...trainingOrder,...tacticsOrder].map(i=>{
  const row=document.createElement('div'),{name}=training[i]
  row.className='training-row'
  row.dataset.stat=String(i)
  row.setAttribute('role','group')
  row.setAttribute('aria-label',name)
  row.innerHTML='<div class="train-info" role="button" tabindex="0" aria-haspopup="dialog">'+upgradeIcon(i)+'<b>'+name+'</b><small></small><div class="bonus"></div></div>'+
    '<button class="train-up" type="button" data-count="1"><strong>강화</strong><small></small></button>'
  const b=row.querySelector('button')!
  bind(b,i)
  const label=row.querySelector<HTMLElement>('.train-info')!
  label.setAttribute('aria-label',name+' 상세 및 일괄 강화')
  label.onclick=()=>{if(s.up[i]!==undefined)trainingSheet(s,i,buy)}
  label.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();label.click()}}
  return {i,row,b,label}
 })
 let tactics=false
 const header=list.querySelector<HTMLElement>('.training-modes')!
 const renderPage=()=>{
  list.classList.toggle('is-tactics',tactics)
  toggle.setAttribute('aria-pressed',String(tactics))
  list.replaceChildren(header,...rows.filter(({i})=>(i>=6)===tactics).map(r=>r.row))
  header.querySelector('b')!.firstChild!.textContent=tactics?'전술 강화':'로비 강화'
  if(tactics){
   const description=document.createElement('div')
   description.className='tactic-help'
   description.textContent='이름을 누르면 횟수를 골라 강화해요. 강화 버튼을 길게 눌러도 돼요.'
   list.append(description)
  }
  list.scrollTop=0
  toggle.textContent=tactics?'‹ 기본':'전술 '+(s.up.length-6)+'/4 ›'
 }
 toggle.onclick=()=>{tactics=!tactics;renderPage()}
 renderPage()
 consolePanel.append(list);host.append(consolePanel)
 list.onscroll=()=>scrollCue(list)
 bounds.disconnect();bounds.observe(list)
 let last=''
 return (blocked:boolean,failure?:string)=>{
  readout(failure)
  const gold=Math.floor(s.gold),key=[...s.up,gold,blocked,failure,s.lesson,s.run.best<15,s.run.best,s.growth.restored].join('/')
  if(last===key)return
  last=key
  const plan=recommendedTraining(s.up,gold)
  const capped=s.up.every((v,i)=>v>=statCap(i))
  const restore=restorationReady(s),title=restore?'도시 복구':'추천 강화'
  all.querySelector('strong')!.textContent=title;all.setAttribute('aria-label',title)
  const preview=restore?'복구 '+fmt(s.growth.restored)+'곳 · 보기':plan.count?'총 +'+fmt(plan.count)+' · −'+fmt(plan.price)+' G':capped?'모두 완료':'골드 부족'
  all.disabled=blocked||(!plan.count&&!restore)
  all.querySelector('small')!.textContent=preview
  all.title=plan.count?'보유 골드로 낮은 레벨부터 균형 있게 강화 · 잔액 '+fmt(gold-plan.price)+' G':preview
  all.setAttribute('aria-description',preview+' · '+all.title)
  all.classList.toggle('long-cost',plan.count>0)
  const first=s.lesson==='done'&&s.run.best<15?[0,1].find(i=>!s.up[i]&&gold>=quote(0,1,i).price):undefined
  const suggest=first??(failure==='hp'?1:failure==='time'&&gold>=quote(s.up[4],1,4).price?4:failure==='time'||s.up.every(lv=>lv===0)?0:-1)
  if(!tactics)toggle.textContent='전술 '+(s.up.length-6)+'/4 ›'
  for(const {i,row,b,label} of rows){
   const locked=s.up[i]===undefined
   row.classList.toggle('locked-stat',locked)
   label.tabIndex=locked?-1:0
   label.setAttribute('aria-disabled',String(locked))
   if(locked){
    row.querySelector('small')!.textContent=unlockAt(i)+'구역 돌파'
    b.disabled=true;b.querySelector('strong')!.textContent='잠김'
    continue
   }
   const lv=s.up[i],max=lv>=statCap(i),current=effect(i,lv),{price}=quote(lv,1,i)
   const short=gold<price
   row.classList.toggle('suggested',!blocked&&suggest===i&&!max&&!short)
   row.classList.toggle('capped',max)
   if(row.dataset.level!==String(lv)){
    row.dataset.level=String(lv)
    row.querySelector('small')!.textContent='Lv.'+lv
    row.querySelector('.bonus')!.textContent=current
   }
   const state=[lv,blocked,short].join('/')
   if(b.dataset.state===state)continue
   b.dataset.state=state
   b.disabled=blocked||max
   b.classList.toggle('short',short&&!b.disabled)
   row.classList.toggle('can-grow',!short&&!max&&!blocked)
   b.querySelector('strong')!.textContent=max?'최대':'강화'
   b.querySelector('small')!.textContent=max?'완료':fmt(price)
   b.setAttribute('aria-label',training[i].name+(max?' 최대 달성':' +1 강화 '+fmt(price)+' G'+(short?' · 골드 얻기':'')))
   b.setAttribute('aria-description',current+(max?'':' → '+effect(i,lv+1)+' · 길게 누르면 10, 50, 100단계씩 연속 강화')+' · 최대 레벨 '+statCap(i))
   if(short&&!b.disabled)b.setAttribute('aria-haspopup','dialog')
   else b.removeAttribute('aria-haspopup')
  }
 }
}

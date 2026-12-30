import {bonus,quote,recommendedTraining,training,trainingMax,trainingOrder} from '../domain/training'
import type {Profile} from '../meta'
import {upgradeIcon} from './lobbyArt'
import {lobbyReadout} from './lobbyReadout'
import {trainingInput} from './trainingInput'

const fmt=(value:number)=>value.toLocaleString('ko-KR')
const effect=(i:number,lv:number)=>'+'+Number(bonus(i,lv).toFixed(2))+training[i].unit
const scrollCue=(el:HTMLElement)=>{
 const range=el.scrollHeight-el.clientHeight
 el.classList.toggle('more-upgrades',range-el.scrollTop>2)
 el.classList.toggle('past-upgrades',el.scrollTop>2)
}
const bounds=new ResizeObserver(items=>items.forEach(item=>scrollCue(item.target as HTMLElement)))
type Buy=(i?:number,count?:number,held?:boolean)=>void

export function lobbyTraining(host:HTMLElement,s:Profile,buy:Buy){
 const consolePanel=document.createElement('div')
 consolePanel.className='rush-console'
 const readout=lobbyReadout(consolePanel,s)
 const list=document.createElement('div')
 list.className='training'
 list.setAttribute('aria-label','로비 강화')
 list.setAttribute('role','group')
 list.innerHTML=`<div class="training-modes">
  <b>로비 강화<i class="scroll-cue" aria-hidden="true"></i></b>
  <small>길게 눌러 연속 강화</small>
  <button class="train-all" aria-label="추천 강화"><strong>추천 강화</strong><small></small></button>
 </div>`
 const all=list.querySelector<HTMLButtonElement>('.train-all')!
 all.onclick=()=>buy()
 const bind=trainingInput(s,buy)
 const rows=trainingOrder.map(i=>{
  const row=document.createElement('div'),{name}=training[i]
  row.className='training-row'
  row.dataset.stat=String(i)
  row.setAttribute('role','group')
  row.setAttribute('aria-label',name)
  row.innerHTML='<div class="train-info">'+upgradeIcon(i)+'<b>'+name+'</b><small></small><div class="bonus"></div></div>'+
    '<button class="train-up" type="button" data-count="1"><strong>강화</strong><small></small></button>'
  const b=row.querySelector('button')!
  bind(b,i)
  list.append(row)
  return {i,row,b}
 })
 consolePanel.append(list);host.append(consolePanel)
 list.onscroll=()=>scrollCue(list)
 bounds.disconnect();bounds.observe(list)
 let last=''
 return (blocked:boolean,failure?:string)=>{
  readout()
  const gold=Math.floor(s.gold),key=[...s.up,gold,blocked,failure,s.lesson,s.run.best<15].join('/')
  if(last===key)return
  last=key
  const plan=recommendedTraining(s.up,gold)
  const capped=s.up.every(v=>v>=trainingMax)
  const preview=plan.count?'총 +'+fmt(plan.count)+' · −'+fmt(plan.price)+' G':capped?'모두 완료':'골드 부족'
  all.disabled=blocked||!plan.count
  all.querySelector('small')!.textContent=preview
  all.title=plan.count?'보유 골드로 낮은 레벨부터 균형 있게 강화 · 잔액 '+fmt(gold-plan.price)+' G':preview
  all.setAttribute('aria-description',preview+' · '+all.title)
  all.classList.toggle('long-cost',plan.count>0)
  const first=s.lesson==='done'&&s.run.best<15?[0,1].find(i=>!s.up[i]&&gold>=quote(0,1,i).price):undefined
  const suggest=first??(failure==='hp'?1:failure==='time'&&gold>=quote(s.up[4],1,4).price?4:failure==='time'||s.up.every(lv=>lv===0)?0:-1)
  for(const {i,row,b} of rows){
   const lv=s.up[i],max=lv>=trainingMax,current=effect(i,lv),{price}=quote(lv,1,i)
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
   b.querySelector('strong')!.textContent=max?'최대':'강화'
   b.querySelector('small')!.textContent=max?'완료':fmt(price)
   b.setAttribute('aria-label',training[i].name+(max?' 최대 달성':' +1 강화 '+fmt(price)+' G'+(short?' · 골드 얻기':'')))
   b.setAttribute('aria-description',current+(max?'':' → '+effect(i,lv+1)+' · 길게 누르면 10, 50, 100단계씩 연속 강화')+' · 최대 레벨 '+trainingMax)
   if(short&&!b.disabled)b.setAttribute('aria-haspopup','dialog')
   else b.removeAttribute('aria-haspopup')
  }
 }
}

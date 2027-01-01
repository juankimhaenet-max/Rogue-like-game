import {type Profile,type Gear,gear,colors,sets,slots,fmt,calc,statNames,itemStats,setsOn} from '../meta'
import {measure} from '../domain/autoEquip'
import {gearTile,setMark,gearRanks} from './gearMarks'
import {setCard} from './gearStudio'
import {openDetail} from './dock'
import {wardrobe} from './wardrobe'
import './gearCompare.css'

const number=(n:number)=>Number(n.toFixed(2)).toLocaleString('ko-KR')
const tint=(n:number)=>n>0?'gain':n<0?'loss':'even'
const diff=(n:number,percent=false)=>n?(n>0?'▲ ':'▼ ')+number(Math.abs(n))+(percent?'%p':''):'동일'
function row(label:string,before:number,after:number,percent=false){
 const change=+(after-before).toFixed(2)
 if(!change)return ''
 const unit=percent?'%':''
 return `<div class="swap-row ${tint(change)}"><span>${label}</span><s>${number(before)}${unit}</s><i>→</i><b>${number(after)}${unit}</b><em>${diff(change,percent)}</em></div>`
}

// Include the full eight-piece set gained or lost and use the same totals as auto-equip.
export function gearComparison(s:Profile,hero:number,g:Gear){
 const slot=gear[g.id].slot,wear=s.load[slot]===g.uid,load=s.load.slice()
 load[slot]=wear?0:g.uid
 const a=measure(s,hero),b=measure(s,hero,load)
 const old=calc(s,hero),next=calc({...s,load},hero)
 const priority=['gearForce','attack','hp','haste','crit','power','armor','evade','boss','speed','range','magnet']
 const keys=new Set([...priority,...Object.keys(old),...Object.keys(next)])
 const rows=Array.from(keys,k=>{
  const name=statNames[k]||k
  return row(name.replace(/%$/,''),old[k]||0,next[k]||0,name.endsWith('%'))
 }).filter(Boolean)
 const extra=[row('전투 추가 피해',a.damage,b.damage,true),row('로비 강화 피해',a.lobby,b.lobby,true),
  row('최종 보스 보너스',a.final,b.final,true)].filter(Boolean)
 return {a,b,rows,extra,load,wear}
}

const icon=(g:Gear)=>'<div class="tiny-gear" aria-hidden="true">'+gearTile(g,0)+'</div>'
const identity=(g:Gear)=>`${icon(g)}<div class="piece-name"><strong>${gear[g.id].name}</strong><small><b style="color:${colors[g.rank]}">${gearRanks[g.rank]} +${g.lv}</b>　${slots[gear[g.id].slot]}</small></div>`
const closeButton='<button class="piece-close" aria-label="닫기">×</button>'
const lockIcon=(locked:boolean)=>`<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="${locked?'M7 11V7a5 5 0 0 1 10 0v4':'M7 11V7a5 5 0 0 1 10 0'}"/><rect x="4" y="10" width="16" height="11" rx="3" fill="currentColor" stroke="none"/><path d="M12 14v3" stroke="#24204d" stroke-linecap="round"/></svg>`
import {gearRules} from '../domain/economy'
function facts(s:Profile,g:Gear){
 const d=gear[g.id],id=d.set
 const effect=(label:string,text:string)=>'<div><b>'+label+'</b><span>'+text+'</span></div>'
 return `<div class="piece-facts">
  ${effect('장비 효과',fmt(itemStats(g)))}
  ${effect('희귀 또는 +5',fmt(d.extra))}
  ${effect('전설부터','고유 효과 ×'+(1+gearRules.eliteOptions[Math.max(4,g.rank)])+' · '+fmt(d.pass))}
  ${effect('초월부터','초월 파동 · 등급마다 +1')}
  ${effect('획득처',d.source.replace('보급 · ',''))}
 </div>${setCard(s,id,setsOn(s)[id])}`
}
function sheet(g:Gear,body:string,interactive:boolean){
 const box=document.createElement('dialog')
 box.className='piece-sheet'
 box.setAttribute('aria-label',gear[g.id].name+(interactive?' 비교':' 상세 보기'))
 box.innerHTML=`<div class="piece-head">${identity(g)}${interactive?'<button class="piece-lock"></button>':''}${closeButton}</div>${body}`
 box.querySelector<HTMLButtonElement>('.piece-close')!.onclick=()=>box.close()
 box.onclose=()=>box.remove()
 document.body.append(box)
 openDetail(box)
 return box
}

export function showGearFacts(s:Profile,id:number,rank:number){
 const g={uid:0,id,rank,lv:s.smith.levels[gear[id].slot],lock:false,fresh:false}
 sheet(g,'<div class="piece-scroll">'+facts(s,g)+'</div>',false)
}

export function inspectGear(s:Profile,hero:number,g:Gear,save:()=>boolean,change:(notice:string,set?:number)=>void){
 const {a,b,rows,extra,load,wear}=gearComparison(s,hero,g)
 const d=gear[g.id],old=s.bag.find(x=>x.uid===s.load[d.slot]),delta=b.power-a.power
 const action=wear?'해제':old?'교체':'장착'
 const effect=(i:number,on:boolean)=>i<0?'':`<div class="piece-suit ${on?'gain':'loss'}">${setMark(i)}${sets[i].name} 세트 ${on?'발동':'해제'}</div>`
 const stats=[...rows,...extra]
 const count=4
 const box=sheet(g,`<div class="piece-scroll">
  <div class="piece-context">${wear?'장착 중 · 해제할 경우':old?gear[old.id].name+' → '+d.name:'빈 부위에 장착할 경우'}</div>
  <div class="swap-power ${tint(delta)}"><span>기본 전투력</span><strong>${number(a.power)} <i>→</i> <b>${number(b.power)}</b></strong><em>${diff(delta)}</em></div>
  ${a.set===b.set?'':effect(a.set,false)+effect(b.set,true)}
  <div class="swap-rows">${stats.slice(0,count).join('')||'<div class="piece-equal">능력치 변화 없음</div>'}</div>
  <div class="piece-more" hidden>
   <div class="swap-rows">${stats.slice(count).join('')}</div>
   ${facts(s,g)}
   <button class="piece-filter">같은 세트 모아 보기 ›</button>
  </div>
 </div>
 <div class="piece-status" role="status"></div>
 <div class="piece-actions"><button class="piece-expand" aria-expanded="false"></button><button class="piece-equip ${wear?'take-off':''}">${action}</button></div>`,true)
 const button=(cls:string)=>box.querySelector<HTMLButtonElement>('.piece-'+cls)!
 const state=box.querySelector<HTMLElement>('.piece-status')!
 const before=wardrobe(s,hero),after=wardrobe({bag:s.bag,load},hero)
 if(before.rank!==after.rank)state.textContent='의상 '+before.code+' → '+after.code+' · '+after.name
 const more=box.querySelector<HTMLElement>('.piece-more')!
 const area=box.querySelector<HTMLElement>('.piece-scroll')!
 const press=button('expand'),lock=button('lock')
 function label(){
  press.textContent=more.hidden?'상세 보기'+(stats.length>count?' +'+(stats.length-count):''):'접기'
  press.setAttribute('aria-expanded',String(!more.hidden))
  lock.setAttribute('aria-label',g.lock?'잠금 해제':'잠금')
  lock.setAttribute('aria-pressed',String(g.lock))
  lock.innerHTML=lockIcon(g.lock)
 }
 label()
 press.onclick=()=>{
  more.hidden=!more.hidden
  label()
  if(more.hidden)area.scrollTop=0
  else if(more.offsetTop>area.clientHeight-60)area.scrollTop=more.offsetTop-52
 }
 const failure=()=>{state.textContent='저장하지 못했어요. 다시 시도해 주세요.'}
 lock.onclick=()=>{
  g.lock=!g.lock
  if(!save()){g.lock=!g.lock;failure();return}
  label()
  state.textContent=g.lock?'잠금 · 합성 및 분해에서 보호됩니다.':'잠금 해제'
  change('')
 }
 button('filter').onclick=()=>{box.close();change('',d.set)}
 button('equip').onclick=()=>{
  if(!box.open||!s.bag.includes(g)||s.load.join()!==a.load.join()){box.close();change('장비가 변경됐어요. 다시 선택하세요.');return}
  const prev=s.load
  s.load=load
  if(!save()){s.load=prev;failure();return}
  box.close()
  change(d.name+' '+action+' 완료')
 }
 return 'exit'
}

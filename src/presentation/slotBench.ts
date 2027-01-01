import {gear,slots,colors,upgrade,upgradeCost,affordable,refundFor,balance,maxRank,type Gear,type Profile} from '../meta'
import {wornPieces} from '../domain/gearCatalog'
import {gearArt} from '../gearArt'
import {stationArt} from './tuningArt'
import type {Goal} from '../domain/shopPlan'
import type {SmithCommit} from '../application/smithing'
import {scrollMark,upgradeLedger,tuningStock} from './slotForge'
import {gearTile,gearRanks} from './gearMarks'
import {amount} from './menuHeader'
import {decision} from './decision'

// A higher grade unlocks the slot cap. The display follows the piece in use.
export function slotBench(pane:HTMLElement,s:Profile,focus:Gear|undefined,
 commit:SmithCommit,ask:(goal:Goal)=>void,select:(g:Gear)=>void,split:(g:Gear)=>void,combine:(g:Gear)=>void){
 pane.classList.add('upgrade-bench')
 const worn=wornPieces(s),best=worn.slice()
 for(const g of s.bag){
  const i=gear[g.id].slot
  if(!best[i]||best[i]!.rank<g.rank)best[i]=g
 }
 const canRaise=(g:Gear|undefined)=>!!g&&g.lv<balance.gearCaps[g.rank]&&affordable(s,g,g.lv+1)
 const order=[best.findIndex((g,i)=>worn[i]&&canRaise(g)),best.findIndex(canRaise),worn.findIndex(Boolean),best.findIndex(Boolean)]
 let slot=focus?gear[focus.id].slot:order.find(i=>i>=0)??-1
 const grid=(selected:number)=>'<div class="smith-slots" aria-label="강화 부위">'+slots.map((name,i)=>{
  const g=worn[i]||best[i]
  return `<button data-forge-slot="${i}" aria-pressed="${selected===i}" aria-label="${name} +${s.smith.levels[i]}${worn[i]?' 착용 중':g?' 보유':' 미보유'}${canRaise(best[i])?' 강화 가능':''}" ${g?'':'disabled'}>
   <div class="tiny-gear">${g?gearTile(g,0,!!worn[i]):scrollMark(i)}</div>
   <span>${name} <b>+${s.smith.levels[i]}</b></span>${canRaise(best[i])?'<i aria-hidden="true">↑</i>':''}
  </button>`
 }).join('')+'</div>'
 const find=(name:string)=>pane.querySelector<HTMLButtonElement>(name)
 function draw(){
  const g=best[slot]
  if(!g){
   pane.innerHTML=grid(-1)+'<div class="smith-empty">'+scrollMark(0)+'<b>강화할 장비가 없어요</b>로비와 전투에서 첫 장비를 얻으세요.<br>분해하면 해당 부위의 스크롤을 얻어요.</div>'
   return
  }
  const item=worn[slot],name=slots[slot],cap=balance.gearCaps[g.rank],capped=g.lv>=cap
  const target=capped?g.lv:g.lv+1
  const cost=upgradeCost(g,target,s)
  const needScroll=cost.scrolls>s.smith.scrolls[slot],needFunds=cost.gold>s.gold||cost.alloy>s.alloy
  const shown=item||g,short=needScroll||needFunds
  const reset=g.lv?'<button class="slot-reset" aria-label="'+name+' 강화 초기화">초기화</button>':''
  const limit=g.rank===maxRank?'최대 강화 달성':'합성하면 다음 강화 한도가 열려요.'
  pane.innerHTML=`<div class="smith-scroll">
   <div class="tune-stage" style="--glow:${colors[shown.rank]}" aria-label="${gear[shown.id].name} +${g.lv}">
    <div class="tune-lights" aria-hidden="true"></div>
    ${tuningStock(s,slot)}
    <div class="tune-core">${gearArt(shown.id)}</div>
    <b class="tune-name"><span>${gearRanks[shown.rank]}</span> ${gear[shown.id].name}</b>
   </div>
   <div class="slot-head">${scrollMark(slot)}<strong>${name} +${g.lv}${capped?'':' → <b>+'+target+'</b>'}</strong>
    <span class="slot-cap">${!capped&&target>20&&target<=s.growth.previousPrices[slot]?'이전 단가 · ':''}한도 +${cap}</span>${reset}</div>
   ${grid(slot)}
  </div>
  <div class="smith-bottom">
   <div class="gear-purse">${capped?'<div class="slot-limit">'+limit+'</div>':upgradeLedger(s,g)}</div>
   ${needScroll||needFunds?'<div class="slot-links">'+(needScroll?'<button class="scroll-source">'+name+' 분해로 스크롤 얻기 ›</button>':'')+(needFunds?'<button class="gear-funds">재화 얻기 ›</button>':'')+'</div>':''}
   ${capped&&g.rank<maxRank?'<button data-combine>합성하러 가기 ›</button>':'<button class="gear-improve" '+(capped||short?'disabled':'')+'>'+(capped?'최대 강화 달성':short?'재료 부족':stationArt.upgrade+name+' 강화 +1')+'</button>'}
  </div>`
  for(const btn of pane.querySelectorAll<HTMLButtonElement>('[data-forge-slot]'))btn.onclick=()=>{
   slot=Number(btn.dataset.forgeSlot)
   select(best[slot]!);draw()
  }
  const improve=find('.gear-improve'),undo=find('.slot-reset'),source=find('.scroll-source'),funds=find('.gear-funds'),go=find('[data-combine]')
  if(go)go.onclick=()=>combine(g)
  if(source)source.onclick=()=>{select(g);split(g)}
  if(funds)funds.onclick=()=>ask({title:name+' +'+target+(needScroll?' · 스크롤은 분해로 획득':''),screen:'gear',item:g.uid,cost:{gold:cost.gold,blue:cost.alloy,red:0}})
  const current=g.lv
  if(improve)improve.onclick=()=>{
   if(!improve.disabled)commit(()=>g.lv===current&&upgrade(s,g,target)&&{message:name+' +'+target+' 강화 완료',piece:g,enhanced:true})
  }
  if(undo)undo.onclick=()=>{
   const paid=refundFor(s,slot)
   decision('bag',name+' 부위 강화 초기화',
    '이 부위의 모든 장비가 +'+current+'에서 +0으로 돌아갑니다.\n골드 '+amount(paid.gold)+' · 다이아 '+amount(paid.alloy)+' · '+name+' 스크롤 '+amount(paid.scrolls)+'장을 돌려받아요.'+
    (s.smith.inherited[slot]?'\n이전 버전에서 올린 단계는 스크롤 반환이 없어요. 다시 강화하려면 스크롤이 필요해요.':''),
    '초기화',()=>commit(()=>g.lv===current&&upgrade(s,g,0)&&{message:name+' 강화 비용 반환 완료',piece:g}))
  }
 }
 draw()
 // The lobby keeps earning gold while this panel is open. Update just the
 // balance unless a button becomes available or a new piece raises a cap.
 let gold=s.gold,blue=s.alloy
 const next=s.next
 return ()=>{
  if(next!==s.next)return true
  if(gold===s.gold&&blue===s.alloy)return false
  const changed=best.some(g=>{
   if(!g||g.lv>=balance.gearCaps[g.rank])return false
   const c=upgradeCost(g,g.lv+1,s)
   return (gold>=c.gold)!==(s.gold>=c.gold)||(blue>=c.alloy)!==(s.alloy>=c.alloy)
  })
  gold=s.gold;blue=s.alloy
  if(changed)return true
  const wallet=pane.querySelector('.tune-stock')
  if(wallet)wallet.outerHTML=tuningStock(s,slot)
  return false
 }
}

// Trigger only after the profile was saved. Each tap gets a new stage.
export function shineUpgrade(box:HTMLElement,level:number){
 const stage=box.querySelector<HTMLElement>('.tune-stage')
 if(!stage)return
 const slot=box.querySelector<HTMLElement>('[data-forge-slot][aria-pressed=true]')
 slot?.classList.add('just-raised')
 const fx=document.createElement('div')
 fx.className='tune-fx'
 fx.setAttribute('aria-hidden','true')
 const points=[[-51,-30],[54,19],[-38,36],[22,-44],[65,-25],[-76,6],[40,39],[-28,-41],[80,2],[-60,28]]
 fx.innerHTML=points.map(([x,y],i)=>'<i style="--x:'+x+'cqh;--y:'+y+'cqh;--delay:'+(i%4*32)+'ms;--spark:'+['#fff6a6','#a1fff9','#fff'][i%3]+'"></i>').join('')+'<strong>+'+level+'</strong>'
 stage.append(fx)
 stage.classList.add('lit')
 window.setTimeout(()=>{slot?.classList.remove('just-raised');stage.classList.remove('lit');fx.remove()},1060)
}

import {gear,slots,colors,maxRank,type Gear,type Profile} from '../meta'
import {gearRanks,gearTile} from './gearMarks'
import {planSet,applySet,setFee,pairIds,validGoals,validTargetRanks,type Pair} from '../domain/targetFusion'
import {pickFusionTargets,targetStrip} from './fusionTargets'
import {stationArt} from './tuningArt'
import type {SmithCommit} from '../application/smithing'
import {guardConfirmation} from './smithConfirm'
import './setFusion.css'

const item=(piece:Gear,label:string)=>`<div><div class="tiny-gear">${gearTile(piece,0)}</div><small>${label}</small></div>`
function row({base,material,goal}:Pair,n:number,review:boolean){
 const next={...base,rank:base.rank+1}
 return `<div class="set-pair"><div class="set-pair-head"><b>${slots[gear[base.id].slot]} · ${goal?'목표 승급':'재료 준비'}${n>1?' ×'+n:''}</b>
  <span>${gearRanks[base.rank]} → <strong style="color:${colors[next.rank]}">${gearRanks[next.rank]}</strong></span></div>
  <div class="set-pair-line">${item(base,gear[base.id].name)}<i>+</i>${item(material,gear[material.id].name)}<i>→</i>${item(next,gear[base.id].name)}</div>
  ${review?'':`<button data-omit="${material.uid}" aria-label="${gear[base.id].name} + ${gear[material.id].name} 한 쌍 제외"><span aria-hidden="true">−</span></button>`}</div>`
}

export function setFusion(box:HTMLElement,s:Profile,save:()=>boolean,commit:SmithCommit,skipped:Pair[],back:()=>void,retry:(message:string)=>void){
 let rank=s.fusionRank,ranks=validTargetRanks(s.fusionRanks)?s.fusionRanks.slice():slots.map(()=>rank)
 // The prototype wrote a suggested full set just by opening the window.
 // A manually applied selection no longer carries a preset ID.
 const suggested=s.fusionSet>=0&&s.fusionRank===maxRank&&ranks.every(r=>r===maxRank)&&
  validGoals(s.fusionGoals)&&s.fusionGoals.every(id=>gear[id]?.set===s.fusionSet)
 let goals=!suggested&&validGoals(s.fusionGoals)?s.fusionGoals.slice():slots.map(()=>-1)
 box.classList.remove('forge-recipe')
 box.classList.add('set-fusion')
 let retained=skipped.length
 const exclusion=()=>({kept:pairIds(skipped.slice(0,retained)),omit:pairIds(skipped.slice(retained))})
 let plan:ReturnType<typeof planSet>
 function draw(review=false,scroll=0){
  if(!review)plan=planSet(s,goals,rank,{...exclusion(),ranks})
  const targets=plan.pairs.filter(p=>p.goal).length,n=plan.pairs.length
  const prepared=n-targets
  const groups=new Map<string,{p:Pair,count:number}>(),used=new Set<Gear>()
  for(const p of plan.pairs){
   const key=[p.base.id,p.material.id,p.base.rank,Number(p.goal)].join('/')
   used.add(p.material)
   const group=groups.get(key)
   if(group)group.count++
   else groups.set(key,{p,count:1})
  }
  const lost=new Set([...used].map(g=>g.id))
  for(const g of s.bag)if(!used.has(g))lost.delete(g.id)
  const high=plan.pairs.filter(p=>p.material.rank>=3).length
  const warning=[lost.size?'마지막 보유 장비 '+lost.size+'종':'',high?'SSR 이상 재료 '+high+'개':''].filter(Boolean).join(' · ')
  const fee=setFee(plan)
  const label='일괄 합성'
  const empty=!plan.total?'위에서 원하는 부위를 눌러 주세요.':plan.ready===plan.total?'목표 등급을 모두 달성했어요.':
   plan.best.some((g,i)=>g&&g.rank<ranks[i]&&g.lock)?'잠긴 기준 장비를 확인하세요.':
   plan.best.filter(Boolean).length===plan.ready?'목표 장비를 먼저 획득하세요.':'같은 부위의 재료가 더 필요해요.'
  const rows=Array.from(groups.values(),g=>row(g.p,g.count,review)).join('')
  const editing=review?'':skipped.length?
   `<div class="pair-tools"><b aria-live="polite">${skipped.length}쌍 제외</b><button data-undo-pair>↶ 되돌리기</button><button data-restore-pairs>전체 복원</button></div>`:
   n?'<div class="pair-hint">장비를 누르면 한 쌍씩 빠져요.</div>':''
  box.classList.toggle('split-review',review)
  box.innerHTML=`<div class="goal-title"><b>${review?'일괄 합성 확인':label}</b><span>${plan.total?'달성 '+plan.ready+'/'+plan.total:'목표 미설정'}</span>
   ${review?'':'<button data-edit-goals>'+stationArt.fusion+'목표 장비 설정</button>'}</div>
   ${review?'<p>재료 '+n+'개를 소모하면 되돌릴 수 없어요.</p>':''}
   <div class="target-strip">${targetStrip(goals,plan.best,ranks,review?'review':'edit')}</div>
   ${editing}
   <div class="salvage-list">${rows||(skipped.length?'<div class="salvage-empty"><b>남은 합성 조합이 없어요.</b>제외한 장비를 복원하거나 목표를 바꿔 보세요.</div>':'<div class="salvage-empty"><b>'+empty+'</b>목표와 같은 모델이 기준 장비로 필요해요.<br>착용·잠금 장비는 재료에서 제외해요.</div>')}</div>
   ${warning?'<div class="forge-alert">'+warning+' 소모</div>':''}
   <div class="forge-cost">${n?'목표 승급 '+targets+'개 · 재료 준비 '+prepared+'개 · '+fee.toLocaleString('ko-KR')+' G'+(fee>s.gold?' 부족':''):'적용한 목표는 다음에도 유지돼요.'}<small>장비마다 한 단계씩 · 결과는 다음 합성부터 사용</small></div>
   <div class="salvage-cta"><button data-cancel>${review?'돌아가기':'직접 합성'}</button><button data-take ${n&&fee<=s.gold?'':'disabled'}>${review?n+'회 합성 확정':n?n+'회 합성 확인':'합성할 장비 없음'}</button></div>`
  if(review)guardConfirmation(box)
  else box.querySelector('.salvage-list')!.scrollTop=scroll
  box.onchange=null
  box.onclick=e=>{
   const btn=(e.target as Element).closest('button')
   if(!btn||btn.disabled||!box.isConnected)return
   if(!review&&(btn.hasAttribute('data-edit-goals')||btn.hasAttribute('data-edit-part'))){
    edit(Number(btn.dataset.editPart??0));return
   }
   if(!review&&(btn.hasAttribute('data-omit')||btn.hasAttribute('data-undo-pair')||btn.hasAttribute('data-restore-pairs'))){
    const y=box.querySelector('.salvage-list')!.scrollTop
    if(btn.hasAttribute('data-restore-pairs'))skipped.length=0
    else if(btn.hasAttribute('data-undo-pair'))skipped.pop()
    else{
     const pair=plan.pairs.find(p=>p.material.uid===Number(btn.dataset.omit))
     if(!pair)return
     skipped.push(pair)
    }
    retained=Math.min(retained,skipped.length)
    draw(false,y);return
   }
   if(btn.hasAttribute('data-cancel')){if(review)draw();else back();return}
   if(!btn.hasAttribute('data-take')||!n)return
   if(!review){draw(true);return}
   commit(()=>{
    if(!applySet(s,plan,exclusion()))return false
    const items=plan.pairs.map(p=>p.base)
    return {message:label+' · '+n+'회 합성 완료',piece:items[0],reward:{items,goals,rank,ranks,targets}}
   })
  }
 }
 function edit(part:number){
  pickFusionTargets(s,goals,ranks,part,(ids,selected)=>{
   if(!box.isConnected)return
   goals=ids;ranks=selected
   rank=goals.some(id=>id>=0)?Math.max(...goals.map((id,i)=>id<0?0:ranks[i])):maxRank
   retained=skipped.length
   if(remember())draw()
  })
 }
 function remember(){
  if(s.fusionSet===-1&&s.fusionRank===rank&&goals.every((id,i)=>id===s.fusionGoals[i]&&ranks[i]===s.fusionRanks[i]))return true
  const oldSet=s.fusionSet,oldRank=s.fusionRank,oldGoals=s.fusionGoals,oldRanks=s.fusionRanks
  s.fusionGoals=goals.slice();s.fusionRank=rank;s.fusionRanks=ranks.slice()
  s.fusionSet=-1
  if(save())return true
  s.fusionSet=oldSet;s.fusionRank=oldRank;s.fusionGoals=oldGoals;s.fusionRanks=oldRanks
  retry('목표를 저장하지 못했어요. 저장 공간을 확인하세요.')
  return false
 }
 draw()
 if(!goals.some(id=>id>=0))edit(0)
}

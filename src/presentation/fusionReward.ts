import {gear,sets,slots,colors,type Gear,type Profile} from '../meta'
import {planSet} from '../domain/targetFusion'
import {gearRanks,gearTile} from './gearMarks'
import type {FusionReward} from '../application/smithing'

export function showFusionReward(previous:HTMLElement,s:Profile,reward:FusionReward,back:()=>void,again:()=>void,kept:ReadonlySet<number>){
 const pane=document.createElement('div')
 pane.className='smith-body forge-reward'
 previous.replaceWith(pane)
 const {items,goals,rank,ranks,targets}=reward
 const next=goals?planSet(s,goals,rank!,{kept,ranks}):undefined
 const groups=new Map<string,{item:Gear,n:number}>()
 for(const item of items){
  const key=[item.id,item.rank].join('/')
  const row=groups.get(key)
  if(row)row.n++
  else groups.set(key,{item,n:1})
 }
 const rows=Array.from(groups.values()).sort((a,b)=>Number(!!goals?.includes(b.item.id))-Number(!!goals?.includes(a.item.id))||b.item.rank-a.item.rank)
 const best=rows[0].item
 const text=next?'목표 장비 달성 '+next.ready+' / '+next.total:'장비 등급 상승'
 const summary=next?[targets?'목표 장비 '+targets+'개':'',items.length>targets?'재료 준비 '+(items.length-targets)+'개':''].filter(Boolean).join(' · '):gear[best.id].name
 pane.style.setProperty('--flare',colors[best.rank])
 pane.innerHTML=`<div class="reward-crown"><small>${text}</small><strong>${next&&next.total>0&&next.ready===next.total?'목표 달성!':'합성 성공!'}</strong>
  <div class="tiny-gear">${gearTile(best,0)}</div><b>${summary}</b></div>
  <div class="forge-prizes">${rows.map(({item:g,n})=>`<div class="prize-row"><div class="tiny-gear">${gearTile(g,0)}</div>
   <div><b>${gear[g.id].name} ${n>1?'×'+n:''}</b><small>${slots[gear[g.id].slot]} · ${sets[gear[g.id].set].name}</small></div>
   <span style="color:${colors[g.rank-1]}">${gearRanks[g.rank-1]}</span> → <strong style="color:${colors[g.rank]}">${gearRanks[g.rank]}</strong></div>`).join('')}</div>
  <div class="prize-actions"><button data-finish>확인</button>${next?.pairs.length?'<button data-again>다음 합성 보기 ›</button>':''}</div>`
 pane.querySelector<HTMLButtonElement>('[data-finish]')!.onclick=back
 const more=pane.querySelector<HTMLButtonElement>('[data-again]')
 if(more)more.onclick=again
}

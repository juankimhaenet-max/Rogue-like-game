import {dismantle,gear,grades,colors,salvageQuote,spare,type Profile,type Gear} from '../meta'
import {partsFor} from '../domain/pilotGrowth'
import {payout,amount} from './menuHeader'
import {partIcon} from './autoArt'
import {gearArt} from '../gearArt'
import {openDetail} from './dock'
import './salvage.css'

// A stack contains interchangeable items only. Protect every equipped, locked
// or preset item again at commit, even if the dialog was left open.
export function salvage(s:Profile,apply:(message:string)=>void,piece?:Gear){
 const dialog=document.createElement('dialog')
 dialog.className='salvage'
 dialog.setAttribute('aria-label','장비 분해')
 const stacks=new Map<string,Gear[]>()
 for(const g of piece?[piece]:s.bag){
  if(!spare(s,g))continue
  const key=[g.id,g.rank,g.lv].join('/')
  const stack=stacks.get(key)
  if(stack)stack.push(g);else stacks.set(key,[g])
 }
 const groups=[...stacks.values()].sort(([a],[b])=>a.rank-b.rank||a.lv-b.lv||a.id-b.id)
 const counts=groups.map(()=>Number(!!piece))
 let review=!!piece,scroll=0
 const list=()=>groups.flatMap((group,i)=>group.slice(0,counts[i]))
 const auto=(i:number)=>{
  const group=groups[i],g=group[0]
  return g.rank<=1&&g.id<48&&!g.lv?group.length-1:0
 }
 function totals(){
  const items=list(),total=salvageQuote(s,items)
  dialog.querySelector<HTMLElement>('.salvage-receipt')!.innerHTML='<b>'+partIcon+' 무기 부품 +'+amount(total?.parts||0)+'</b>'+
   (total?'<div class="pay-row">'+payout(total.gold,total.blue,total.red)+'</div>':'<small>장비를 눌러 선택하세요</small>')
  const take=dialog.querySelector<HTMLButtonElement>('[data-take]')!
  take.disabled=!total
  take.textContent=(items.length?items.length+'개 ':'')+(review?'분해 확정':'선택 확인')
 }
 function draw(){
  const row=(stack:Gear[],i:number)=>{
   const g=stack[0],d=gear[g.id],selected=counts[i]
   if(review&&!selected)return ''
   const art=gearArt(g.id)+'<div><b>'+d.name+' '+(g.lv?'+'+g.lv:'')+'</b>'+
    '<small style="color:'+colors[g.rank]+'">'+grades[g.rank]+' · 부품 '+partsFor(g.rank)+'개</small></div>'
   return '<div class="salvage-row'+(selected?' picked':'')+'">'+(review?art+'<b>× '+selected+'</b>':
    '<button data-pick="'+i+'" aria-pressed="'+!!selected+'">'+art+'</button>'+
    (stack.length>1?'<button aria-label="'+d.name+' 하나 빼기" data-less="'+i+'" '+(selected?'':'disabled')+'>−</button>':'')+
    '<button data-all-stack="'+i+'" aria-label="'+d.name+' 전체 선택">'+(stack.length===1?selected?'✓':'＋':selected+'/'+stack.length)+'</button>')+'</div>'
  }
  dialog.innerHTML='<div class="salvage-title"><b>'+(review?'분해할 장비 확인':'장비 분해')+'</b><button data-close>닫기</button></div>'+
   '<p>'+(review?'분해하면 되돌릴 수 없어요. 강화 비용은 전액 반환돼요.':'착용 · 잠금 · 프리셋 장비는 안전하게 보호돼요.')+'</p>'+
   (review||!groups.length?'':'<div class="salvage-auto"><button data-spares '+(groups.some((_,i)=>auto(i)>0)?'':'disabled')+'>미강화 일반·고급 중복 선택</button><button data-reset>해제</button></div>')+
   '<div class="salvage-list">'+(groups.map(row).join('')||'<div class="salvage-empty">'+partIcon+'<b>분해할 여분 장비가 없어요</b>로비 사냥이나 전투 보상으로<br>새 장비를 모아 보세요.</div>')+'</div>'+
   '<div class="salvage-receipt"></div><div class="salvage-cta"><button data-cancel>'+(review&&!piece?'다시 선택':'취소')+'</button><button data-take></button></div>'
  dialog.querySelector<HTMLElement>('.salvage-list')!.scrollTop=review?0:scroll
  totals()
 }
 dialog.onclick=e=>{
  const btn=(e.target as Element).closest('button')
  if(!btn||btn.disabled)return
  const d=btn.dataset
  if(!review)scroll=dialog.querySelector<HTMLElement>('.salvage-list')!.scrollTop
  if(d.close!==undefined||d.cancel!==undefined&&(piece||!review)){dialog.close();return}
  if(d.take!==undefined){
   if(!review){review=true;draw();return}
   const items=list(),total=salvageQuote(s,items)
   if(!total||!dismantle(s,items))return
   dialog.close()
   apply('무기 부품 +'+total.parts+' · 보유 '+s.armory.parts+'개')
   return
  }
  if(d.pick||d.less||d.allStack){
   const i=Number(d.pick??d.less??d.allStack),n=groups[i].length
   counts[i]=d.less?Math.max(0,counts[i]-1):d.allStack?counts[i]===n?0:n:(counts[i]+1)%(n+1)
   const line=btn.closest('.salvage-row')!
   const selected=counts[i]
   line.classList.toggle('picked',!!selected)
   line.querySelector('[data-pick]')!.setAttribute('aria-pressed',String(!!selected))
   const less=line.querySelector<HTMLButtonElement>('[data-less]')
   if(less)less.disabled=!selected
   line.querySelector('[data-all-stack]')!.textContent=n===1?selected?'✓':'＋':selected+'/'+n
   totals();return
  }
  if(d.spares!==undefined)counts.forEach((_,i)=>counts[i]=auto(i))
  if(d.reset!==undefined)counts.fill(0)
  if(d.cancel!==undefined)review=false
  draw()
 }
 draw()
 dialog.onclose=()=>dialog.remove()
 document.body.append(dialog);openDetail(dialog)
 dialog.querySelector<HTMLButtonElement>('[data-close]')!.focus({preventScroll:true})
}

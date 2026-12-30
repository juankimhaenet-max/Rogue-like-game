import {rules} from '../domain/campaign'
import {crafted} from '../domain/gearCatalog'
import {duplicateCount,compareItems} from '../domain/autoEquip'
import {dismantle,gear,grades,colors,slots,sets,scrollYield,salvageQuote,spare,type Profile,type Gear} from '../meta'
import {scrollMark,scrollSummary} from './slotForge'
import {payout,amount} from './menuHeader'
import {partIcon} from './autoArt'
import {gearTile} from './gearMarks'
import {openDetail} from './dock'
import './salvage.css'

// A stack contains interchangeable items only. Protect every equipped, locked
// or preset item again at commit, even if the dialog was left open.
export function salvage(s:Profile,apply:(message:string)=>void,piece?:Gear,keep?:Gear){
 const dialog=document.createElement('dialog')
 dialog.className='salvage'
 dialog.setAttribute('aria-label','장비 분해')
 const {swap}=compareItems(s,s.run.pilot)
 const stacks=new Map<string,Gear[]>()
 for(const g of piece?[piece]:s.bag){
  if(g===keep||!spare(s,g))continue
  const key=[g.id,g.rank,g.lv].join('/')
  const stack=stacks.get(key)
  if(stack)stack.push(g);else stacks.set(key,[g])
 }
 const groups=[...stacks.values()].sort(([a],[b])=>a.rank-b.rank||a.lv-b.lv||a.id-b.id)
 const counts=groups.map(()=>Number(!!piece))
 const all=new Map<number,number>()
 for(const x of s.bag)all.set(x.id,1+(all.get(x.id)||0))
 let review=!!piece,scroll=0,slot=keep?gear[keep.id].slot:-1,rank=-1,set=-1,preserve=!keep
 const fingerprint=(x:Gear)=>[x.uid,x.id,x.rank,x.lv,x.lock].join('/')
 let receipt=piece?[fingerprint(piece)]:[]
 const list=()=>groups.flatMap((group,i)=>group.slice(0,counts[i]))
 const totalProtected=s.bag.filter(g=>g===keep||!spare(s,g)).length
 const shown=(i:number)=>{
  const g=groups[i][0],d=gear[g.id]
  return (rank<0||g.rank===rank)&&(slot<0||d.slot===slot)&&(set<0||d.set===set)
 }
 const auto=(i:number)=>{
  const group=groups[i],n=shown(i)?duplicateCount(group,rank===2?2:1):0
  if(!n||!preserve)return n
  const size=rules.fusion[group[0].rank]
  return Math.min(n,group.length%size)
 }
 const filters=()=>{
  const pick=(key:string,label:string,arr:string[],idx:number)=>'<select data-split="'+key+'" aria-label="분해 '+label+'">'+['전체 '+label,...arr].map((v,i)=>'<option value="'+(i-1)+'" '+(idx===i-1?'selected':'')+'>'+v+'</option>').join('')+'</select>'
  return '<div class="split-filters">'+pick('slot','부위',slots,slot)+pick('rank','등급',grades,rank)+pick('set','세트',sets.map(d=>d.name),set)+'</div>'
 }
 function totals(){
  const items=list(),total=salvageQuote(s,items)
  const receipt=dialog.querySelector<HTMLElement>('.salvage-receipt')!
  receipt.setAttribute('aria-live','polite')
  receipt.innerHTML=total?'<div class="scroll-summary">'+scrollSummary(total.scrolls,true)+'</div>'+
   '<b>'+partIcon+' 무기 부품 +'+amount(total.parts)+'</b><div class="pay-row">'+payout(total.gold,0,0)+'</div>':
   '<div class="split-hint">'+(slot<0?'분해하면 같은 부위 스크롤을 얻어요':slots[slot]+' 스크롤 '+amount(s.smith.scrolls[slot])+'장 보유')+'</div>'
  const take=dialog.querySelector<HTMLButtonElement>('[data-take]')!
  take.disabled=!total
  take.textContent=(items.length?items.length+'개 ':'')+(review?'분해 확정':'선택 확인')
 }
 function draw(){
  const row=(stack:Gear[],i:number)=>{
   const g=stack[0],d=gear[g.id],selected=counts[i]
   if(review?!selected:!shown(i))return ''
   const art='<div class="tiny-gear">'+gearTile(g,swap(g))+'</div><div><b>'+d.name+' '+(g.lv?'+'+g.lv:'')+'</b>'+
    '<small style="color:'+colors[g.rank]+'">'+grades[g.rank]+' · '+sets[d.set].name+'</small><div class="split-yield">'+scrollMark(d.slot)+slots[d.slot]+' 스크롤 +'+amount(scrollYield(g.rank)*(review?selected:1))+'</div></div>'
   return '<div class="salvage-row'+(selected?' picked':'')+'">'+(review?art+'<b>× '+selected+'</b>':
    '<button data-pick="'+i+'" aria-pressed="'+!!selected+'">'+art+'</button>'+
    (stack.length>1?'<button aria-label="'+d.name+' 하나 빼기" data-less="'+i+'" '+(selected?'':'disabled')+'>−</button>':'')+
    '<button data-all-stack="'+i+'" aria-label="'+d.name+' 전체 선택">'+(stack.length===1?selected?'✓':'＋':selected+'/'+stack.length)+'</button>')+'</div>'
  }
  const selected=list(),sensitive=selected.filter(g=>g.rank>=3||crafted(g.id)).length
  const used=new Map<number,number>()
  for(const g of selected)used.set(g.id,1+(used.get(g.id)||0))
  const last=Array.from(used).filter(([id,n])=>n===all.get(id)).length
  const warnings=[sensitive?'조립·영웅 이상 '+sensitive+'개':'',last?'마지막 보유 장비 '+last+'종':''].filter(Boolean)
  dialog.classList.toggle('split-review',review)
  const autoCount=groups.reduce((n,_,i)=>n+auto(i),0)
  const reserved=preserve?groups.reduce((n,group,i)=>n+(shown(i)?duplicateCount(group,rank===2?2:1)-auto(i):0),0):0
  const hint=review?'분해한 장비는 사라져요. 부위 강화는 유지돼요.':
   reserved?'합성용 중복 '+reserved+'개 보호 중 · 합성 보관을 끄면 마지막 1개만 남기고 중복을 선택할 수 있어요.':
    '장비 '+totalProtected+'개 보호 중 · 중복 선택 시 '+(preserve?'합성할 묶음을 보관하고 장비를 1개 이상 남겨요.':'같은 장비마다 1개를 남겨요.')
  dialog.innerHTML='<div class="salvage-title"><b>'+(review?'분해할 장비 확인':keep?slots[gear[keep.id].slot]+' 스크롤 얻기':'장비 분해')+'</b><button data-close>닫기</button></div>'+
   '<p>'+hint+'</p>'+(review&&warnings.length?'<b class="split-alert">'+warnings.join(' · ')+' 포함</b>':'')+
   (review||!groups.length?'':filters()+'<div class="salvage-auto"><button data-reserve aria-pressed="'+preserve+'">합성 보관 '+(preserve?'ON':'OFF')+'</button><button data-spares '+(autoCount?'':'disabled')+'>'+(rank===2?'희귀':rank<0?'일반·고급':grades[rank])+' 중복 '+autoCount+'개</button><button data-reset>해제</button></div>')+
   '<div class="salvage-list">'+(groups.map(row).join('')||(groups.length?'<div class="salvage-empty">이 조건의 여분 장비가 없어요.<button data-clear>필터 해제</button></div>':'<div class="salvage-empty">'+partIcon+'<b>분해할 여분 장비가 없어요</b>로비 사냥이나 전투 보상으로<br>새 장비를 모아 보세요.</div>'))+'</div>'+
   '<div class="salvage-receipt"></div><div class="salvage-cta"><button data-cancel>'+(review&&!piece?'다시 선택':'취소')+'</button><button data-take></button></div>'
  dialog.querySelector<HTMLElement>('.salvage-list')!.scrollTop=review?0:scroll
  totals()
 }
 dialog.onchange=e=>{
  const item=e.target as HTMLSelectElement,value=Number(item.value)
  if(item.dataset.split==='slot')slot=value
  if(item.dataset.split==='rank')rank=value
  if(item.dataset.split==='set')set=value
  scroll=0;draw()
 }
 dialog.onclick=e=>{
  const btn=(e.target as Element).closest('button')
  if(!dialog.open||!btn||btn.disabled)return
  const d=btn.dataset
  if(!review)scroll=dialog.querySelector<HTMLElement>('.salvage-list')!.scrollTop
  if(d.close!==undefined||d.cancel!==undefined&&(piece||!review)){dialog.close();return}
  if(d.take!==undefined){
   if(!review){receipt=list().map(fingerprint);review=true;draw();return}
   const items=list(),total=salvageQuote(s,items)
   if(!total||items.length!==receipt.length||items.some((x,i)=>receipt[i]!==fingerprint(x))||!dismantle(s,items)){dialog.close();apply('장비가 변경됐어요. 분해할 장비를 다시 선택하세요.');return}
   dialog.close()
   const earned=total.scrolls.map((n,i)=>n?slots[i]+' +'+amount(n):'').filter(Boolean)
   apply(items.length+'개 분해 · '+(earned.length>2?'스크롤 '+earned.length+'종 +'+amount(total.scrolls.reduce((a,b)=>a+b,0)):earned.join(' · ')+' 스크롤')+' · 부품 +'+amount(total.parts)+' · 골드 +'+amount(total.gold))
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
  if(d.clear!==undefined){slot=rank=set=-1;scroll=0}
  if(d.reserve!==undefined){
   preserve=!preserve
   if(preserve)groups.forEach((g,i)=>{if(shown(i)&&duplicateCount(g,rank===2?2:1)>auto(i))counts[i]=Math.min(counts[i],auto(i))})
  }
  if(d.spares!==undefined)counts.forEach((_,i)=>{if(shown(i))counts[i]=auto(i)})
  if(d.reset!==undefined)counts.fill(0)
  if(d.cancel!==undefined)review=false
  draw()
 }
 draw()
 dialog.onclose=()=>dialog.remove()
 document.body.append(dialog);openDetail(dialog)
 dialog.querySelector<HTMLButtonElement>('[data-close]')!.focus({preventScroll:true})
}

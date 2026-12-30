import {compareItems} from '../domain/autoEquip'
import {dismantle,gear,colors,slots,sets,scrollYield,salvageQuote,spare,type Profile,type Gear} from '../meta'
import {scrollMark,scrollSummary} from './slotForge'
import {payout,amount} from './menuHeader'
import {partIcon} from './autoArt'
import {gearTile,gearRanks as grades} from './gearMarks'
import type {SmithCommit} from '../application/smithing'
import {guardConfirmation} from './smithConfirm'
import './salvage.css'

// A stack contains interchangeable items only. Protect every equipped, locked
// or preset item again at commit, even if the dialog was left open.
export function salvage(dialog:HTMLElement,s:Profile,commit:SmithCommit,cancel:()=>void,keep?:Gear){
 dialog.classList.add('salvage')
 const {swap}=compareItems(s,s.run.pilot)
 const stacks=new Map<string,Gear[]>()
 for(const g of s.bag){
  if(g===keep||!spare(s,g))continue
  const key=[g.id,g.rank,g.lv].join('/')
  const stack=stacks.get(key)
  if(stack)stack.push(g);else stacks.set(key,[g])
 }
 const groups=[...stacks.values()].sort(([a],[b])=>a.rank-b.rank||a.lv-b.lv||a.id-b.id)
 const counts=groups.map(()=>0)
 const all=new Map<number,number>()
 for(const x of s.bag)all.set(x.id,1+(all.get(x.id)||0))
 let review=false,scroll=0,slot=keep?gear[keep.id].slot:-1,rank=-1,set=-1
 const fingerprint=(x:Gear)=>[x.uid,x.id,x.rank,x.lv,x.lock].join('/')
 let receipt:string[]=[]
 const list=()=>groups.flatMap((group,i)=>group.slice(0,counts[i]))
 const totalProtected=s.bag.filter(g=>g===keep||!spare(s,g)).length
 const shown=(i:number)=>{
  const g=groups[i][0],d=gear[g.id]
  return (rank<0||g.rank<=rank)&&(slot<0||d.slot===slot)&&(set<0||d.set===set)
 }
 const auto=(i:number)=>shown(i)&&rank>=0?groups[i].length:0
 const filters=()=>{
  const pick=(key:string,label:string,arr:string[],idx:number)=>'<select data-split="'+key+'" aria-label="분해 '+label+'">'+['전체 '+label,...arr].map((v,i)=>'<option value="'+(i-1)+'" '+(idx===i-1?'selected':'')+'>'+v+'</option>').join('')+'</select>'
  return '<div class="split-filters">'+pick('slot','부위',slots,slot)+pick('set','세트',sets.map(d=>d.name),set)+'</div>'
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
   const art='<div class="tiny-gear">'+gearTile(g,swap(g))+'</div><div class="split-info"><b>'+d.name+'</b>'+
    '<small>'+slots[d.slot]+' · '+sets[d.set].name+'</small><div class="split-yield">'+scrollMark(d.slot)+slots[d.slot]+' 스크롤 +'+amount(scrollYield(g.rank)*(review?selected:1))+'</div></div>'
   return '<div class="salvage-row'+(selected?' picked':'')+'" style="--loot:'+colors[g.rank]+'">'+(review?art+'<b>× '+selected+'</b>':
    '<button data-pick="'+i+'" aria-pressed="'+!!selected+'">'+art+'</button>'+
    (stack.length>1?'<button aria-label="'+d.name+' 하나 빼기" data-less="'+i+'" '+(selected?'':'disabled')+'>−</button>':'')+
    '<button data-all-stack="'+i+'" aria-label="'+d.name+' 전체 선택">'+(stack.length===1?selected?'✓':'＋':selected+'/'+stack.length)+'</button>')+'</div>'
  }
  const selected=list(),sensitive=selected.filter(g=>g.rank>=3).length
  const used=new Map<number,number>()
  for(const g of selected)used.set(g.id,1+(used.get(g.id)||0))
  const last=Array.from(used).filter(([id,n])=>n===all.get(id)).length
  const warnings=[sensitive?'SSR 이상 '+sensitive+'개':'',last?'마지막 보유 장비 '+last+'종':''].filter(Boolean)
  dialog.classList.toggle('split-review',review)
  const autoCount=groups.reduce((n,_,i)=>n+auto(i),0)
  const range=rank<0?'등급 선택':grades[rank]+' 이하'
  const hint=review?'분해를 확정하면 되돌릴 수 없어요.':'착용 · 잠금 장비 '+totalProtected+'개 보호 중'
  const options=['등급 선택',...grades.map(n=>n+' 이하')].map((v,i)=>'<option value="'+(i-1)+'" '+(rank===i-1?'selected':'')+'>'+v+'</option>').join('')
  dialog.innerHTML=(review?'':filters())+
   (review||!groups.length?'':'<div class="salvage-auto"><select data-split="rank" aria-label="분해 등급">'+options+'</select><button data-spares '+(autoCount?'':'disabled')+'>'+(rank<0?'일괄 분해':range+' '+autoCount+'개 전부 분해')+'</button></div>')+
   '<p>'+hint+'</p>'+(review&&warnings.length?'<div class="split-alert">'+warnings.join(' · ')+' 포함</div>':'')+
   '<div class="salvage-list">'+(groups.map(row).join('')||(groups.length?'<div class="salvage-empty">이 조건의 여분 장비가 없어요.<button data-clear>필터 해제</button></div>':'<div class="salvage-empty">'+partIcon+'<b>분해할 여분 장비가 없어요</b>로비 사냥이나 전투 보상으로<br>새 장비를 모아 보세요.</div>'))+'</div>'+
   '<div class="salvage-receipt"></div><div class="salvage-cta"><button data-cancel>'+(review?'다시 선택':keep?'강화로':'선택 해제')+'</button><button data-take></button></div>'
  dialog.querySelector<HTMLElement>('.salvage-list')!.scrollTop=review?0:scroll
  totals()
  if(review)guardConfirmation(dialog)
 }
 dialog.onchange=e=>{
  const item=e.target as HTMLSelectElement,value=Number(item.value)
  if(item.dataset.split==='slot')slot=value
  if(item.dataset.split==='rank')rank=value
  if(item.dataset.split==='set')set=value
  counts.fill(0);scroll=0;draw()
 }
 dialog.onclick=e=>{
  const btn=(e.target as Element).closest('button')
  if(!dialog.isConnected||!btn||btn.disabled)return
  const d=btn.dataset
  if(!review)scroll=dialog.querySelector<HTMLElement>('.salvage-list')!.scrollTop
  if(d.cancel!==undefined&&!review){
   if(keep)cancel()
   else{counts.fill(0);slot=rank=set=-1;scroll=0;draw()}
   return
  }
  if(d.spares!==undefined){
   counts.forEach((_,i)=>counts[i]=auto(i))
   if(list().length){receipt=list().map(fingerprint);review=true;draw()}
   return
  }
  if(d.take!==undefined){
   if(!review){receipt=list().map(fingerprint);review=true;draw();return}
   const items=list(),total=salvageQuote(s,items)
   commit(()=>{
    if(!total||items.length!==receipt.length||items.some((x,i)=>receipt[i]!==fingerprint(x))||!dismantle(s,items))return false
    const earned=total.scrolls.map((n,i)=>n?slots[i]+' +'+amount(n):'').filter(Boolean)
    const scrolls=earned.length>1?'스크롤 '+earned.length+'종 +'+amount(total.scrolls.reduce((a,b)=>a+b,0)):(earned[0]||'')+' 스크롤'
    return {message:items.length+'개 분해 · '+scrolls+' · 부품 +'+amount(total.parts)+' · 골드 +'+amount(total.gold)}
   })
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
  if(d.clear!==undefined){slot=rank=set=-1;scroll=0;counts.fill(0)}
  if(d.reset!==undefined)counts.fill(0)
  if(d.cancel!==undefined)review=false
  draw()
 }
 draw()
}

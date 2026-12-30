import {balance,bulk,catalysts,colors,consume,fusionQuote,gear,grades,price,rapidPlan,sets,slots,type Gear,type Profile} from '../meta'
import {rules} from '../domain/campaign'
import {gearTile} from './gearMarks'
import {openDetail} from './dock'
import './fusion.css'

type Done=(message:string,piece?:Gear,count?:number)=>void
const tile=(g:Gear)=>'<div class="tiny-gear">'+gearTile(g,0)+'</div>'
const color=(rank:number)=>'<em class="forge-grade" style="color:'+colors[rank]+'">'+grades[rank]+'</em>'
const changeMessage='가방에 변동이 있어요. 재료를 다시 확인하세요.'
function openForge(){
 const box=document.createElement('dialog')
 box.className='salvage forge'
 box.setAttribute('aria-label','장비 합성')
 box.onclose=()=>box.remove()
 document.body.append(box)
 openDetail(box)
 return box
}
const title=(name:string)=>'<div class="salvage-title"><b>'+name+'</b><button data-close>닫기</button></div>'

// The review shows only what survives the cascade. Never silently substitute
// a different set when additional items arrive while this dialog is open.
export function rapidFusion(s:Profile,done:Done){
 const plan=rapidPlan(s)
 if(!plan.total)return '같은 이름과 등급의 미강화 장비가 더 필요해요.'
 const box=openForge(),count=plan.results.reduce((n,x)=>n+x.count,0)
 const group=new Map<string,number>()
 for(const g of plan.inputs){
  const key=g.id+'-'+g.rank;group.set(key,(group.get(key)||0)+1)
 }
 const rows=(results:boolean)=>{
  const list=results?plan.results:Array.from(group,([k,count])=>{const [id,rank]=k.split('-').map(Number);return {id,rank,count}})
  return list.sort((a,b)=>b.rank-a.rank||a.id-b.id).map(({id,rank,count})=>
   '<div class="salvage-row">'+tile({id,rank,lv:0,uid:0,lock:false,fresh:false})+'<div><b>'+gear[id].name+'</b><small>'+color(rank)+' · '+sets[gear[id].set].name+'</small></div><b>× '+count+'</b></div>').join('')
 }
 box.innerHTML=title('일괄 합성')+'<p>일반~희귀 중 이름과 등급이 같은 여분만 합쳐요. 강화·장착·잠금·편성·조립 장비는 보호해요.</p>'+
  '<div class="forge-tabs"><button data-show="1" aria-pressed="true">결과 '+count+'개</button><button data-show="0" aria-pressed="false">소모 '+plan.inputs.length+'개</button></div>'+
  '<div class="salvage-list">'+rows(true)+'</div><div class="forge-cost">가방 '+s.bag.length+' → '+(s.bag.length-plan.inputs.length+count)+'개 · 재화 소모 없음</div>'+
  '<div class="salvage-cta"><button data-cancel>취소</button><button data-take>'+plan.total+'회 합성하기</button></div>'
 box.onclick=e=>{
  const btn=(e.target as Element).closest('button')
  if(!btn||!box.open)return
  if(btn.dataset.show){
   for(const x of box.querySelectorAll('[data-show]'))x.setAttribute('aria-pressed',String(x===btn))
   const list=box.querySelector('.salvage-list')!
   list.innerHTML=rows(btn.dataset.show==='1');list.scrollTop=0
  }else if(btn.hasAttribute('data-take')){
   const before=s.next,n=bulk(s,plan)
   box.close()
   const best=s.bag.filter(g=>g.uid>=before).sort((a,b)=>b.rank-a.rank)[0]
   done(n?n+'회 합성 완료':changeMessage,best,n)
  }else box.close()
 }
 box.querySelector<HTMLButtonElement>('[data-close]')!.focus({preventScroll:true})
 return 'exit'
}

export function chooseFusion(s:Profile,g:Gear,done:Done){
 const size=rules.fusion[g.rank]-1,choices=catalysts(s,g) // Excludes protected pieces.
 if(!(size>0)||g.lock||choices.length<size)return '합성에 필요한 장비를 확인하세요.'
 const box=openForge(),base={...g},item=gear[g.id],result={...base,rank:g.rank+1}
 const stacks=new Map<string,Gear[]>()
 for(const x of choices){
  const key=x.id+'/'+x.lv,stack=stacks.get(key)
  if(stack)stack.push(x);else stacks.set(key,[x])
 }
 const groups=Array.from(stacks.values()),counts=groups.map(()=>0)
 const stamp=(x:Gear)=>[x.uid,x.id,x.rank,x.lv,x.lock].join('/')
 const snapshot=new Map<Gear,string>()
 for(const x of [g,...choices])snapshot.set(x,stamp(x))
 const remaining=new Map<number,number>()
 for(const x of s.bag)remaining.set(x.id,1+(remaining.get(x.id)||0))
 let review=false,scroll=0
 const fill=()=>{
  let left=size
  for(const [i,group] of groups.entries()){
   counts[i]=Math.min(left,group.length)
   left-=counts[i]
  }
 }
 const items=()=>groups.flatMap((group,i)=>group.slice(0,counts[i]))
 const selected=()=>counts.reduce((n,c)=>n+c,0)
 const stale=(arr:Gear[])=>arr.some(x=>snapshot.get(x)!==stamp(x))||!fusionQuote(s,arr)
 function draw(){
  const picked=items(),n=picked.length
  const loss=new Map<number,number>()
  let gold=0,blue=0
  for(const x of picked){
   const refund=price(x.lv)
   gold+=refund.gold;blue+=refund.alloy
   loss.set(x.id,1+(loss.get(x.id)||0))
  }
  const last=Array.from(loss,([id,count])=>count===remaining.get(id)?gear[id].name:'').filter(Boolean)
  const row=(group:Gear[],i:number)=>{
   const x=group[0],d=gear[x.id],qty=counts[i]
   if(review&&!qty)return ''
   const label=d.name+' +'+x.lv
   const body=tile(x)+'<div><b>'+label+'</b><small>'+sets[d.set].name+' · '+(review?'소모':group.length+'개 보유')+'</small></div>'
   return '<div class="salvage-row'+(qty?' picked':'')+'">'+(review?body+'<b>× '+qty+'</b>':
    '<button data-pick="'+i+'" aria-pressed="'+!!qty+'">'+body+'</button>'+
    '<button data-minus="'+i+'" aria-label="'+label+' 빼기" '+(qty?'':'disabled')+'>−</button><b class="forge-count">'+qty+'</b>'+
    '<button data-plus="'+i+'" aria-label="'+label+' 추가" '+(qty===group.length||n>=size?'disabled':'')+'>＋</button>')+'</div>'
  }
  box.classList.toggle('split-review',review)
  box.innerHTML=title(review?'합성 최종 확인':'장비 합성')+
   '<div class="forge-preview">'+tile(base)+'<div><b>'+item.name+' +'+base.lv+'</b><div>'+color(base.rank)+' → '+color(result.rank)+'</div><small>강화 한도 +'+balance.gearCaps[base.rank]+' → +'+balance.gearCaps[result.rank]+'</small></div>'+tile(result)+'</div>'+
   '<p>'+(s.load.includes(g.uid)?'착용 중인 ':'')+'기준 장비의 강화와 편성을 유지해요.</p>'+
   (review?'<div class="forge-alert">아래 '+n+'개가 사라져요.'+(last.length?' 마지막 보유 장비 '+last.length+'종 포함':'')+'</div>':
    '<div class="forge-choose"><b>'+slots[item.slot]+' 재료 '+n+' / '+size+'</b><button data-fill>자동 선택</button><button data-clear>해제</button></div>')+
   '<div class="salvage-list">'+groups.map(row).join('')+'</div>'+
   '<div class="forge-cost" aria-live="polite">'+(gold?'강화비 반환　골드 '+gold.toLocaleString('ko-KR')+' · 다이아 '+blue.toLocaleString('ko-KR'):'같은 부위·등급 · 재화 소모 없음')+'</div>'+
   '<div class="salvage-cta"><button data-cancel>'+(review?'다시 선택':'취소')+'</button><button data-take '+(n===size?'':'disabled')+'>'+(review?grades[result.rank]+' 합성 확정':n<size?'재료 '+(size-n)+'개 더 선택':'합성 결과 확인')+'</button></div>'
  box.querySelector('.salvage-list')!.scrollTop=review?0:scroll
 }
 box.onclick=e=>{
  const btn=(e.target as Element).closest('button')
  if(!box.open||!btn||btn.disabled)return
  const d=btn.dataset
  if(!review)scroll=box.querySelector('.salvage-list')!.scrollTop
  if('close' in d||'cancel' in d&&!review){box.close();return}
  if('take' in d){
   const arr=[g,...items()]
   if(stale(arr)){box.close();done(changeMessage);return}
   if(review){
    const ok=consume(s,arr)
    box.close()
    if(ok)done(grades[g.rank]+' '+item.name+' +'+g.lv+' 합성 완료',g,1)
    else done(changeMessage)
    return
   }
   review=true
  }
  if('cancel' in d)review=false
  if('fill' in d){fill();scroll=0}
  if('clear' in d)counts.fill(0)
  const i=Number(d.plus??d.minus??d.pick)
  if(groups[i]){
   if('minus' in d)counts[i]=Math.max(0,counts[i]-1)
   else if(counts[i]<groups[i].length&&selected()<size)counts[i]++
   else if('pick' in d&&counts[i])counts[i]--
   else return
  }
  draw()
 }
 fill();draw()
 box.querySelector<HTMLButtonElement>('[data-close]')!.focus({preventScroll:true})
 return 'exit'
}

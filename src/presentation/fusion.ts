import {balance,bulk,calc,pieceDamage,scrollYield,catalysts,colors,consume,fusionQuote,gear,grades,rapidPlan,sets,slots,spare,type Gear,type Profile} from '../meta'
import {basePower,rules} from '../domain/campaign'
import {crafted} from '../domain/gearCatalog'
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

const stamp=(g:Gear)=>[g.uid,g.id,g.rank,g.lv,g.lock].join('/')
const tabs=(batch:boolean)=>`<div class="forge-tabs">
 <button data-single aria-pressed="${!batch}">직접 합성</button>
 <button data-bulk aria-pressed="${batch}">일괄 합성</button></div>`

// Offer only a real two-item recipe. The material picker is scoped to the
// selected base and the approval revalidates the exact two object identities.
export function chooseFusion(s:Profile,initial:Gear|undefined,done:Done){
 const box=openForge()
 let base=initial,material:Gear|undefined,slot=-1,review=false,scroll=0
 let baseKey=base?stamp(base):'',materialKey=''
 let choices:Gear[]=[],plan:ReturnType<typeof rapidPlan>,mixed=false,outputs=true
 const close=()=>box.close()
 const stale=()=>{close();done(changeMessage)}
 const eligible=()=>{
  const count=new Map<number,number>()
  const key=(g:Gear)=>g.rank*slots.length+gear[g.id].slot
  for(const g of s.bag)if(spare(s,g))count.set(key(g),(count.get(key(g))||0)+1)
  return s.bag.filter(g=>!g.lock&&rules.fusion[g.rank]&&(slot<0||gear[g.id].slot===slot)&&
   (count.get(key(g))||0)>Number(spare(s,g))).sort((a,b)=>
    Number(s.load.includes(b.uid))-Number(s.load.includes(a.uid))||b.rank-a.rank||a.id-b.id)
 }
 const comparison=(before:Gear,after:Gear)=>{
  const load=s.load.slice();load[gear[before.id].slot]=before.uid
  const worn=s.bag.filter(g=>load.includes(g.uid))
  const power=(x:Gear)=>basePower(s.run,calc({...s,load,bag:worn.map(g=>g===before?x:g)},s.run.pilot),s.up)
  const a=power(before),b=power(after)
  return '<div class="forge-gain"><div>착용 시 기본 전투력 <b>'+a.toLocaleString('ko-KR')+' → '+b.toLocaleString('ko-KR')+'</b></div>'+
   '<div>전투 추가 피해 <b>+'+pieceDamage(before)+'% → +'+pieceDamage(after)+'%</b></div></div>'
 }
 const cell=(g:Gear|undefined,label:string,action:string,hot=false)=>
  `<button data-cell="${action}" aria-label="${label} ${g?gear[g.id].name:'선택'}" class="${hot?'hot':''}"
    ${review||action==='output'||!g?'disabled':''}>
    ${g?tile(g):'<div class="forge-empty">'+(action==='output'?'✦':'＋')+'</div>'}<em>${label}</em>
   </button>`
 const option=(group:Gear[],i:number)=>{
  const x=group[0],d=gear[x.id],worn=s.load.includes(x.uid),picked=x===material
  const tag=worn?'착용':!spare(s,x)?'편성':crafted(d.id)?'조립':group.length>1?'×'+group.length:''
  return `<button data-pick="${i}" data-uid="${x.uid}" aria-pressed="${picked}" aria-label="${d.name} ${grades[x.rank]} ${slots[d.slot]} ${tag} ${sets[d.set].name}">
   ${tile(x)}${tag?'<em>'+tag+'</em>':''}<div>${d.name}</div></button>`
 }
 function draw(){
  const items=base?catalysts(s,base):eligible()
  const stacks=new Map<string,Gear[]>()
  for(const item of items){
   const key=spare(s,item)?item.id+'/'+item.rank:'u'+item.uid
   const stack=stacks.get(key)
   if(stack)stack.push(item);else stacks.set(key,[item])
  }
  const groups=[...stacks.values()]
  choices=groups.map(group=>group[0])
  const d=base&&gear[base.id],out=base&&{...base,rank:base.rank+1}
  const picker='<select aria-label="기준 부위" data-slot>'+['전체 부위',...slots].map((name,i)=>
    '<option value="'+(i-1)+'" '+(slot===i-1?'selected':'')+'>'+name+'</option>').join('')+'</select>'
  const materialInfo=material&&gear[material.id]
  const last=material&&s.bag.filter(x=>x.id===material!.id).length===1
  const risk=[last?'마지막 1개':'',material&&crafted(material.id)?'조립 장비':'',material&&material.rank>=5?'신화 이상':''].filter(Boolean)
  const step=review?'합성 최종 확인':base?'재료 선택':'기준 장비 선택'
  const controls=base?'<button data-fill '+(!items.length?'disabled':'')+'>자동 선택</button><button data-clear>처음부터</button>':picker
  const details=base&&d&&out?
    `<div class="forge-result"><b>${d.name} · ${slots[d.slot]} +${base.lv}</b>
    <div>${color(base.rank)} → ${color(out.rank)}　강화 한도 +${balance.gearCaps[base.rank]} → +${balance.gearCaps[out.rank]}</div></div>`:
    '<div class="forge-result">같은 등급과 부위 2개로 한 등급 올려요.<br>기준 장비의 이름과 세트가 남아요.</div>'
  const info=base&&d?materialInfo&&material?
   `${materialInfo.name} · ${sets[materialInfo.set].name} 1개 소모`:
   `${color(base.rank)} ${slots[d.slot]} 1개 필요 · 다른 세트도 가능`:
   '합성 가능한 장비만 표시 · 잠금 장비 제외'
  box.classList.toggle('split-review',review)
  box.classList.add('forge-recipe')
  box.innerHTML=title('장비 합성')+(review?'':tabs(false))+
   `<div class="forge-stage" data-ready="${!!material}" style="--flare:${out?colors[out.rank]:'#7fefff'}">
    <div class="forge-bench">${cell(base,'기준','base',!base)}<i>+</i>${cell(material,'재료','material',!!base&&!material)}<i>➜</i>${cell(out,'결과','output')}</div>
    ${details}</div>`+
   '<div class="forge-choose"><b>'+step+'</b>'+(review?'':controls)+'</div>'+
   '<div class="salvage-list">'+(review&&base&&d&&material&&materialInfo?
    `<div class="forge-confirm">
     <div>유지 · ${d.name} / ${sets[d.set].name} 세트${s.load.includes(base.uid)?' · 착용 중':''}</div>
     ${comparison(base,out!)}
     <div class="forge-alert">${info}${risk.length?'<br>'+risk.join(' · '):''}</div>
     <p>이 재료를 분해하면 ${slots[d.slot]} 스크롤 ${scrollYield(material.rank)}장을 얻어요. 합성하면 재료가 사라지고 스크롤은 받지 않아요.</p></div>`:
    groups.length?'<div class="forge-inventory">'+groups.map(option).join('')+'</div>':
    '<div class="salvage-empty">같은 부위와 등급의 장비가 더 필요해요.<br>착용·편성·잠금 중인 재료는 보호돼요.</div>')+'</div>'+
   '<div class="forge-cost" aria-live="polite">'+(review?'부위 강화 유지 · 추가 비용 없음':info)+'</div>'+
   '<div class="salvage-cta"><button data-cancel>'+(review?'다시 선택':base?'기준 변경':'닫기')+'</button><button data-take '+
    (material?'':'disabled')+'>'+(review&&out?grades[out.rank]+' 합성 확정':material?'합성 결과 확인':base?'재료 1개 선택':'장비를 선택하세요')+'</button></div>'
  box.querySelector('.salvage-list')!.scrollTop=review?0:scroll
 }
 function choose(x?:Gear){
  material=x;materialKey=x?stamp(x):''
 }
 function start(){
  base=undefined;baseKey='';choose();review=false;scroll=0
 }
 function drawBatch(rebuild:boolean){
  if(rebuild){plan=rapidPlan(s,mixed);outputs=true}
  const count=plan.results.reduce((n,x)=>n+x.count,0)
  const group=new Map<string,number>()
  for(const g of plan.inputs){
   const key=g.id+'-'+g.rank;group.set(key,(group.get(key)||0)+1)
  }
  const rows=outputs?plan.results.slice():Array.from(group,([k,count])=>{
   const [id,rank]=k.split('-').map(Number);return {id,rank,count}
  })
  const body=rows.sort((a,b)=>b.rank-a.rank||a.id-b.id).map(({id,rank,count})=>
   '<div class="salvage-row">'+tile({id,rank,lv:s.smith.levels[gear[id].slot],uid:0,lock:false,fresh:false})+
    '<div><b>'+gear[id].name+'</b><small>'+color(rank)+' · '+sets[gear[id].set].name+'</small></div><b>× '+count+'</b></div>').join('')
  const lost=new Set(plan.inputs.map(g=>g.id)),consumed=new Set(plan.inputs)
  for(const item of s.bag)if(!consumed.has(item))lost.delete(item.id)
  for(const row of plan.results)lost.delete(row.id)
  box.classList.toggle('split-review',review)
  box.classList.remove('forge-recipe')
  box.innerHTML=title(review?'일괄 합성 확인':'장비 합성')+(review?'':tabs(true))+
   (review?'<p>재료 '+plan.inputs.length+'개로 '+count+'개를 만들어요. 합성 후 되돌릴 수 없어요.</p>':
   '<p>일반~희귀 여분을 2개씩 영웅까지 합쳐요. 장착·편성·잠금·조립 장비는 보호해요.</p>'+
   '<div class="forge-choose"><b>같은 등급 · 같은 부위</b><button data-mix aria-pressed="'+mixed+'">'+(mixed?'다른 세트 포함':'같은 이름만')+' ⇄</button></div>')+
   (lost.size?'<div class="forge-alert">마지막 보유 장비 '+lost.size+'종이 사라져요.</div>':'')+
   '<div class="forge-tabs"><button data-show="1" aria-pressed="'+outputs+'">결과 '+count+'개</button><button data-show="0" aria-pressed="'+!outputs+'">소모 '+plan.inputs.length+'개</button></div>'+
   '<div class="salvage-list">'+(body||'<div class="salvage-empty">합칠 여분이 없어요.<br>'+(mixed?'부위와 등급이 같은 장비가 필요해요.':'다른 세트 포함으로 바꿔 보세요.')+'</div>')+'</div>'+
   '<div class="forge-cost">가방 '+s.bag.length+' → '+(s.bag.length-plan.inputs.length+count)+'개 · 추가 비용 없음</div>'+
   '<div class="salvage-cta"><button data-cancel>'+(review?'다시 선택':'취소')+'</button><button data-take '+(!plan.total?'disabled':'')+'>'+plan.total+'회 '+(review?'합성 확정':'합성 확인')+'</button></div>'
 }
 let batch=false
 box.onchange=e=>{
  const select=e.target as HTMLSelectElement
  if(select.hasAttribute('data-slot')){slot=Number(select.value);scroll=0;draw()}
 }
 box.onclick=e=>{
  const btn=(e.target as Element).closest('button')
  if(!box.open||!btn||btn.disabled)return
  const a=btn.dataset
  if('close' in a){close();return}
  if('bulk' in a){batch=true;review=false;drawBatch(true);return}
  if('single' in a){batch=false;review=false;draw();return}
  if(batch){
   if('mix' in a){mixed=!mixed;drawBatch(true);return}
   if('show' in a){outputs=a.show==='1';drawBatch(false);return}
   if('cancel' in a){
    if(!review){close();return}
    review=false;drawBatch(true);return
   }
   if('take' in a&&plan.total){
    if(!review){review=true;outputs=false;drawBatch(false);return}
    const before=s.next,n=bulk(s,plan)
    if(!n){stale();return}
    close()
    const best=s.bag.filter(g=>g.uid>=before).sort((a,b)=>b.rank-a.rank)[0]
    done(n+'회 합성 완료',best,n)
   }
   return
  }
  if(!review)scroll=box.querySelector('.salvage-list')!.scrollTop
  if('cancel' in a){
   if(review)review=false
   else if(base)start()
   else{close();return}
  }
  if('clear' in a||a.cell==='base')start()
  if(a.cell==='material')choose()
  if('fill' in a){choose(choices[0]);scroll=0}
  if(a.pick!==undefined){
   const x=choices[Number(a.pick)]
   if(base)choose(material===x?undefined:x)
   else{base=x;baseKey=stamp(x);scroll=0}
  }
  if('take' in a&&base&&material){
   const arr=[base,material]
   if(stamp(base)!==baseKey||stamp(material)!==materialKey||!fusionQuote(s,arr)){stale();return}
   if(review){
    if(!consume(s,arr)){stale();return}
    close();done(grades[base.rank]+' '+gear[base.id].name+' +'+base.lv+' 합성 완료',base,1)
    return
   }
   review=true
  }
  draw()
 }
 draw()
 box.querySelector<HTMLButtonElement>('[data-close]')!.focus({preventScroll:true})
 return 'exit'
}

import {fusionFee} from '../domain/economy'
import {balance,calc,pieceDamage,scrollYield,catalysts,colors,consume,fusionQuote,gear,sets,slots,spare,type Gear,type Profile} from '../meta'
import {basePower,rules} from '../domain/campaign'
import {setFusion} from './setFusion'
import type {Pair} from '../domain/targetFusion'
import {gearTile,gearRanks as grades} from './gearMarks'
import type {SmithCommit} from '../application/smithing'
import {guardConfirmation} from './smithConfirm'
import {stationArt} from './tuningArt'
import './fusion.css'

const tile=(g:Gear)=>'<div class="tiny-gear">'+gearTile(g,0)+'</div>'
const color=(rank:number)=>'<em class="forge-grade" style="color:'+colors[rank]+'">'+grades[rank]+'</em>'
const changeMessage='가방에 변동이 있어요. 재료를 다시 확인하세요.'
const stamp=(g:Gear)=>[g.uid,g.id,g.rank,g.lv,g.lock].join('/')
// Offer only a real two-item recipe. The material picker is scoped to the
// selected base and the approval revalidates the exact two object identities.
export function chooseFusion(box:HTMLElement,s:Profile,initial:Gear|undefined,batch:boolean,commit:SmithCommit,close:()=>void,retry:(text:string)=>void,save:()=>boolean,skipped:Pair[]){
 box.classList.add('salvage','forge')
 let base:Gear|undefined,material:Gear|undefined,slot=-1,review=false,scroll=0
 let baseKey='',materialKey=''
 let choices:Gear[]=[]
 const openBatch=()=>setFusion(box,s,save,commit,skipped,()=>chooseFusion(box,s,initial,false,commit,close,retry,save,skipped),retry)
 box.classList.remove('set-fusion')
 const stale=()=>retry(changeMessage)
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
    ${g?tile(g):'<div class="forge-empty">'+(action==='output'?stationArt.fusion:'＋')+'</div>'}<em>${label}</em>
   </button>`
 const option=(group:Gear[],i:number)=>{
  const x=group[0],d=gear[x.id],worn=s.load.includes(x.uid),picked=x===material
  const tag=worn?'착용':group.length>1?'×'+group.length:''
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
  const risk=[last?'마지막 1개':'',material&&material.rank>=5?'신화 이상':''].filter(Boolean)
  const fee=base?fusionFee(base.rank):0,cost=fee?fee.toLocaleString('ko-KR')+' G'+(fee>s.gold?' 부족':''):'무료'
  const step=review?'합성 최종 확인':base?'재료 선택':'기준 장비 선택'
  const controls=base?'<button data-fill '+(!items.length?'disabled':'')+'>자동 선택</button><button data-clear>처음부터</button>':picker
  const details=base&&d&&out?
    `<div class="forge-result"><b>${d.name} · ${slots[d.slot]} +${base.lv}</b>
    <div>${color(base.rank)} → ${color(out.rank)}　강화 한도 +${balance.gearCaps[base.rank]} → +${balance.gearCaps[out.rank]}</div></div>`:
    '<div class="forge-result">같은 부위 · 같은 등급 <b>2개</b>로 한 단계 승급</div>'
  const info=base&&d?materialInfo&&material?
   `${materialInfo.name} · ${sets[materialInfo.set].name} 1개 소모`:
   `${color(base.rank)} ${slots[d.slot]} 1개 필요 · 다른 세트도 가능`:
   '기준 장비의 이름과 세트는 그대로 유지돼요.'
  box.classList.toggle('split-review',review)
  box.classList.add('forge-recipe')
  box.innerHTML=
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
    '<div class="salvage-empty">같은 부위와 등급의 장비가 더 필요해요.<br>착용·잠금 중인 재료는 보호돼요.</div>')+'</div>'+
   '<div class="forge-cost" aria-live="polite">'+(review?'부위 강화 유지 · '+cost:info+(base?' · '+cost:''))+'</div>'+
   '<div class="salvage-cta">'+(review?'<button data-cancel>다시 선택</button>':'<button data-bulk>'+stationArt.fusion+'일괄 합성</button>')+'<button data-take '+
    (material&&fee<=s.gold?'':'disabled')+'>'+(review&&out?grades[out.rank]+' 합성 확정':material?'합성 결과 확인':base?'재료 1개 선택':'장비를 선택하세요')+'</button></div>'
  box.querySelector('.salvage-list')!.scrollTop=review?0:scroll
  if(review)guardConfirmation(box)
 }
 function choose(x?:Gear){
  material=x;materialKey=x?stamp(x):''
 }
 function start(){
  base=undefined;baseKey='';choose();review=false;scroll=0
 }
 box.onchange=e=>{
  const select=e.target as HTMLSelectElement
  if(review)return
  if(select.hasAttribute('data-slot')){slot=Number(select.value);scroll=0;draw()}
 }
 box.onclick=e=>{
  const btn=(e.target as Element).closest('button')
  if(!box.isConnected||!btn||btn.disabled)return
  const a=btn.dataset
  if('bulk' in a){openBatch();return}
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
    const piece=base
    commit(()=>consume(s,arr)&&{message:grades[piece.rank]+' '+gear[piece.id].name+' +'+piece.lv+' 합성 완료',piece,reward:{items:[piece],targets:1}})
    return
   }
   review=true
  }
  draw()
 }
 if(batch)openBatch()
 else{
  if(initial&&!initial.lock&&catalysts(s,initial).length){base=initial;baseKey=stamp(base)}
  draw()
 }
}

import {type Profile,type Gear,assemblyCost,assemblyQuote,consume,craft,fmt,gear,grades,ingredients,sets,slots,itemStats} from '../meta'
import {canCraft,gates,itemPool,routeHint} from '../domain/progression'
import {compareItems} from '../domain/autoEquip'
import {gearArt} from '../gearArt'
import {decision} from './decision'
import {gearTile,signalText} from './gearMarks'
import {equipmentDialog} from './gearStudio'
import {gearGuide} from './gearGuide'
import {openDetail} from './dock'
import './workshop.css'

const label=(g:Gear)=>grades[g.rank]+' +'+g.lv+' · #'+g.uid
const partIds=[...new Set(craft.flatMap(r=>r.input))]
function source(s:Profile,id:number){
 const d=gear[id]
 if(s.bag.some(g=>g.id===id))return '장착·잠금·편성 중'
 if(d.set>=itemPool(s))return routeHint(gates.gear[d.set],gates.gearSeconds[d.set])
 return '로비 · 전투에서 획득'
}
export function workshop(s:Profile,hero:number,change:(msg:string,result?:Gear)=>void){
 const sheet=equipmentDialog('장비 조립')
 sheet.classList.add('workshop')
 sheet.insertAdjacentHTML('beforeend',`<div class="recipe-hint"></div><div class="blueprints"></div>
 <div class="bench"></div><button data-make></button>`)
 const list=sheet.querySelector<HTMLElement>('.blueprints')!,bench=sheet.querySelector<HTMLElement>('.bench')!
 const make=sheet.querySelector<HTMLButtonElement>('[data-make]')!
 const hint=sheet.querySelector<HTMLElement>('.recipe-hint')!
 hint.setAttribute('role','status')
 const stamp=()=>[s.next,s.core,canCraft(s),itemPool(s),s.run.best,s.autoFuse].join('/')
 let state='',index=-1,message=''
 const picks=new Map<number,number>()
 const {swap}=compareItems(s,hero)
 function draw(reset=false){
  const top=reset?0:bench.scrollTop
  const options=new Map(partIds.map(id=>[id,ingredients(s,id)]))
  const rows=craft.map((spec,i)=>({i,d:gear[spec.out],n:spec.input.filter(id=>options.get(id)!.length).length}))
  if(index===-1)index=rows.reduce((best,next)=>next.n>best.n?next:best).i
  const open=canCraft(s),ready=rows.filter(r=>r.n===2).length
  hint.textContent=message||(!open?routeHint(gates.craft,120)+' 시 해금':'재료 완비 '+ready+' / '+rows.length+'종　·　레드다이아 '+s.core.toLocaleString()+'개')
  list.innerHTML=rows.map(({i,d,n})=>`<button data-plan="${i}" aria-pressed="${i===index}" aria-label="${d.name} 재료 ${n} / 2">${gearArt(d.id)}<small data-ready="${n===2}">${n}/2</small></button>`).join('')
  const spec=craft[index],item=gear[spec.out]
  const selected=spec.input.map(id=>{
   const choices=options.get(id)!
   const uid=picks.get(id)
   return uid===undefined?choices[0]:choices.find(g=>g.uid===uid)
  })
  const exact=selected.filter((g):g is Gear=>!!g)
  const quote=assemblyQuote(s,index,exact)
  const result:Gear={uid:s.next,id:item.id,rank:Math.max(2,...exact.map(g=>g.rank)),lv:0,fresh:true,lock:false}
  const delta=swap(result)
  const expected=exact.length===2?'완성':'최소'
  const inputs=spec.input.map((id,k)=>{
   const choices=options.get(id)!,g=selected[k]
   const why=choices.length?(g?'': '<option value="">재료를 다시 선택</option>'):''
   return `<div class="component" data-have="${!!g}">${gearArt(id)}<b>${gear[id].name}</b>${choices.length?
    '<select aria-label="'+gear[id].name+' 재료" data-part="'+id+'">'+why+choices.map(x=>'<option value="'+x.uid+'" '+(x===g?'selected':'')+'>'+label(x)+'</option>').join('')+'</select>':
    '<small>'+source(s,id)+'</small>'}</div>`
  }).join('')
  const refund=quote&&(quote.gold||quote.blue)?'강화 환급 · 골드 '+quote.gold.toLocaleString()+' / 다이아 '+quote.blue.toLocaleString():'강화 비용은 전액 반환돼요.'
  bench.innerHTML=`<div class="product"><div class="tiny-gear">${gearTile(result,delta)}</div><div><b>${item.name}</b>
   <small>${slots[item.slot]} · ${sets[item.set].name} 세트</small>
   <strong data-delta="${Math.sign(delta)}">${expected} ${grades[result.rank]} · ${signalText(delta,false)}</strong></div></div>
   <div class="make-pass">${fmt(itemStats(result))}</div>
   <div class="need-parts">${inputs}</div>
   <p>높은 재료 등급을 계승해요. 최소 희귀부터 시작하며 강화는 +0이 돼요. ${refund}</p>
   <p>장착·잠금·편성 장비는 재료에서 제외돼요.</p>
   <div class="make-utils"><button data-guide>등급표 · 신화 드롭 확률</button><button data-auto aria-pressed="${s.autoFuse}">획득 시 자동 합성 ${s.autoFuse?'ON':'OFF'}</button></div>
   <p>자동 합성을 켜면 일반~희귀 여분 장비가 상위 등급으로 합쳐져요. 남길 재료는 가방에서 잠가 주세요.</p>`
  bench.scrollTop=top
  make.disabled=!quote||s.core<assemblyCost
  make.textContent=!open?'조립 잠김':!quote?'재료 '+exact.length+' / 2':s.core<assemblyCost?'레드다이아 '+(assemblyCost-s.core)+'개 부족':'조립하기 · 레드다이아 '+assemblyCost+'개'
  make.onclick=()=>{
   if(!quote||make.disabled)return
   const consumeList=exact.map(x=>gear[x.id].name+' '+label(x)).join('\n')
   const warning=exact.some(x=>x.rank>=4||x.lv>0)?'\n강화 또는 전설 이상 장비가 소모돼요.':''
   decision('bag',item.name+' 조립',consumeList+warning+'\n레드다이아 '+quote.cost+'개 소모\n'+refund+'\n결과 · '+grades[quote.rank]+' '+item.name+' +0\n'+signalText(delta,false)+' (장착 시)','조립 확정',()=>{
    if(!sheet.open)return
    if(!consume(s,exact,index)){message='재료나 비용이 바뀌었어요. 다시 확인해 주세요.';draw();return}
    const created=s.bag[s.bag.length-1]
    sheet.close()
    change(grades[created.rank]+' '+item.name+' 조립 완료',created)
   })
  }
  state=stamp()
 }
 list.onclick=e=>{
  const b=(e.target as Element).closest<HTMLButtonElement>('[data-plan]')
  if(!b)return
  index=Number(b.dataset.plan);message='';draw(true)
 }
 bench.onchange=e=>{
  const input=e.target as HTMLSelectElement
  if(!input.dataset.part||!input.value)return
  picks.set(Number(input.dataset.part),Number(input.value));message='';draw()
 }
 bench.onclick=e=>{
  const b=(e.target as Element).closest('button')
  if(!b)return
  if(b.hasAttribute('data-guide'))gearGuide(s)
  if(b.hasAttribute('data-auto')){
   s.autoFuse=!s.autoFuse;message='획득 시 자동 합성 '+(s.autoFuse?'ON':'OFF');change(message);draw()
  }
 }
 draw();openDetail(sheet)
 return ()=>{
  if(!sheet.open)return false
  if(state!==stamp()&&!sheet.inert&&!(CSS.supports('selector(select:open)')&&sheet.querySelector('select:open')))draw()
  return true
 }
}

import {type Profile,type Gear,gear,grades,colors,sets,slots,heroes} from '../meta'
import {bossLoadout} from '../domain/sortieBoss'
import {regular,missingSlots,wornPieces} from '../domain/gearCatalog'
import {sortNames,type View,type measure} from '../domain/autoEquip'
import {gates,itemPool,routeHint} from '../domain/progression'
import {setMark} from './gearMarks'
import {gearArt} from '../gearArt'
import {amount} from './menuHeader'
import {openDetail} from './dock'
import {costume} from './wardrobe'
import {portraitPose} from './runner'
import './gearStudio.css'

export function equipmentDialog(title:string){
 const sheet=document.createElement('dialog')
 sheet.setAttribute('aria-label',title)
 sheet.className='gear-studio'
 sheet.innerHTML=`<header><b>${title}</b><button aria-label="창 닫기" data-close>×</button></header>`
 sheet.addEventListener('close',()=>sheet.remove())
 sheet.querySelector<HTMLButtonElement>('[data-close]')!.onclick=()=>sheet.close()
 document.body.append(sheet)
 return sheet
}
export function sortDialog(view:View,apply:(v:View)=>void){
 const d=equipmentDialog('가방 정렬')
 const next={...view}
 d.insertAdjacentHTML('beforeend',`<div class="sort-box">${sortNames.map((label,i)=>`<button data-mode="${i}">${label}</button>`).join('')}</div>
 <div class="sort-pair"><button data-flip></button><button data-worn>장착 장비 숨김</button></div>
 <p>전투력 변화순은 지금 장비를 교체했을 때 오르는 수치를 먼저 보여요. 세트 완성과 해제도 계산에 포함돼요.</p>
 <footer><button data-reset>초기화</button><button data-save>정렬 적용</button></footer>`)
 function refresh(){
  const select=(key:string,fn:()=>boolean)=>d.querySelector(key)!.setAttribute('aria-pressed',String(fn()))
  sortNames.forEach((_,i)=>select('[data-mode="'+i+'"]',()=>next.sort===i))
  select('[data-flip]',()=>next.reverse)
  select('[data-worn]',()=>next.hideWorn)
  d.querySelector('[data-flip]')!.textContent=next.reverse?'역순 ↑':'기본 순서 ↓'
 }
 d.onclick=e=>{
  const b=(e.target as Element).closest('button')
  if(!b||!d.open)return
  if(b.hasAttribute('data-save')){d.close();apply(next);return}
  if(b.hasAttribute('data-mode'))next.sort=Number(b.dataset.mode)
  if(b.hasAttribute('data-flip'))next.reverse=!next.reverse
  if(b.hasAttribute('data-worn'))next.hideWorn=!next.hideWorn
  if(b.hasAttribute('data-reset'))Object.assign(next,{sort:0,reverse:false,hideWorn:false,slot:-1,rank:-1,set:-1})
  refresh()
 }
 refresh();openDetail(d)
 return 'exit'
}

// Temporary pieces are drawn without mutating the save, unlocking grades,
// reserving inventory UIDs or granting any bonus.
export function fitting(s:Profile,h:number,id:number,rank:number,full=false){
 const d=equipmentDialog('착용 미리보기')
 const item=gear[id],set=sets[item.set]
 const original=wornPieces(s)
 let tier=rank,mode=full?2:1
 d.classList.add('fitting-gear')
 d.insertAdjacentHTML('beforeend',`<div class="try-stage"><canvas width="600" height="600"></canvas>
  <div class="try-item">${gearArt(id)}<b>${item.name}</b></div>
  <strong></strong></div>
  <div class="try-tabs">${['현재 모습','한 부위','세트 전체'].map((t,i)=>`<button data-outfit="${i}">${t}</button>`).join('')}</div>
  <div class="try-grades">${grades.map((t,i)=>`<button data-grade="${i}" style="--tone:${colors[i]}">${t}</button>`).join('')}</div>
  <p>${heroes[h].name} · ${set.name}　/　등급을 눌러 외형을 비교하세요.<br>미리보기에서는 장비와 능력치가 바뀌지 않아요.</p>`)
 const canvas=d.querySelector('canvas')!,c=canvas.getContext('2d')!
 function draw(){
  const pieces=original.slice()
  if(mode)for(let slot=0;slot<slots.length;slot++){
   if(mode===1&&slot!==item.slot)continue
   const index=slot===item.slot?id:regular[item.set][slot]
   pieces[slot]={uid:0,id:index,rank:tier,lv:0,fresh:false,lock:false}
  }
  c.clearRect(0,0,600,600)
  portraitPose(c,h,s,costume(pieces,h))
  const label=mode?grades[tier]+' · '+(mode===2?set.name:slots[item.slot]):'현재 장착 중'
  d.querySelector('strong')!.textContent=label
  canvas.setAttribute('aria-label',heroes[h].name+' '+label)
  for(const b of d.querySelectorAll<HTMLButtonElement>('[data-grade]'))b.setAttribute('aria-pressed',String(!!mode&&tier===Number(b.dataset.grade)))
  for(const b of d.querySelectorAll<HTMLButtonElement>('[data-outfit]'))b.setAttribute('aria-pressed',String(mode===Number(b.dataset.outfit)))
 }
 d.onclick=e=>{
  const b=(e.target as Element).closest('button')
  if(!b||!d.open)return
  if(b.dataset.grade!==undefined){tier=Number(b.dataset.grade);mode=mode||1}
  if(b.dataset.outfit!==undefined)mode=Number(b.dataset.outfit)
  draw()
 }
 draw();openDetail(d)
 return 'exit'
}

export function setCard(s:Profile,i:number,n:number,pieces:(Gear|undefined)[],detail=false){
 const q=sets[i],absent=missingSlots(s,i)
 const headers=n===slots.length?'발동 중':!absent.length?'장착 가능':itemPool(s)<=i?routeHint(gates.gear[i],gates.gearSeconds[i]):'미보유 · '+absent.join(' ')
 const parts=detail?'':`<div class="set-parts">${slots.map((name,j)=>{
  const g=pieces[j],active=g&&gear[g.id].set===i
  const owned=active?g:s.bag.find(x=>gear[x.id].set===i&&gear[x.id].slot===j)
  return `<div class="${active?'on':owned?'have':'absent'}" title="${name}">${gearArt(owned?.id??regular[i][j])}<small>${active?'✓':owned?'보유':name}</small></div>`
 }).join('')}</div>`
 return `<div class="set-panel${n===8?' live':''}"><div><b>${setMark(i)}${q.name}　${n} / 8</b><small>${q.title}</small></div>${parts}
 <p>${q.desc}</p><em>${headers}</em></div>`
}

type Plan=ReturnType<typeof measure>
const signed=(n:number)=>(n>0?'+':'')+Number(n.toFixed(2)).toLocaleString('ko-KR')
export const comparison=(a:Plan,b:Plan)=>'기본 전투력 '+signed(b.power-a.power)+' · 전투 피해 '+signed(b.damage-a.damage)+'%p'
export function changes(s:Profile,a:Plan,b:Plan){
 const list=b.load.map((uid,i)=>uid&&a.load[i]!==uid?s.bag.find(g=>g.uid===uid):undefined).filter((g):g is Gear=>!!g)
 const bonus=(plan:Plan)=>bossLoadout({...s,load:plan.load}).percent
 const summary=list.map(g=>gear[g.id].name+' +'+g.lv).join(', ')
 const effect=a.set===b.set?'':(a.set<0?'':sets[a.set].name+' 효과 해제\n')+(b.set<0?'':sets[b.set].name+' 효과 발동\n')
 return `기본 전투력　${amount(a.power)} → ${amount(b.power)}
로비 강화 피해　+${a.lobby}% → +${b.lobby}%
전투 추가 피해　${a.damage}% → ${b.damage}%
최종 보스 총 보너스　+${a.boss}% → +${b.boss}%
생존 예상　${a.survival} → ${b.survival} HP
최종 보스 피해 보너스　+${bonus(a)}% → +${bonus(b)}%
${effect}
교체 ${list.length}개 · ${summary}`
}

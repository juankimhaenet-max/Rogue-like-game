import {type Profile,type Gear,gear,sets,slots} from '../meta'
import {bossLoadout} from '../domain/sortieBoss'
import {missingSlots} from '../domain/gearCatalog'
import type {measure} from '../domain/autoEquip'
import {gates,itemPool,routeHint} from '../domain/progression'
import {setMark} from './gearMarks'
import {amount} from './menuHeader'
import {openDetail} from './dock'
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
const orderIcons:Record<number,string>={
 5:'<path d="M9 3 3 6l-2 5 5 2v8h12v-8l5-2-2-5-6-3q-.5 5-3 5T9 3Z"/>',
 1:'<path d="m12 2 3 6.3 7 .9-5 5 1.2 7-6.2-3.4-6.2 3.4L7 14 2 9.2l7-.9Z"/>',
 3:'<path d="m12 2 10 5-10 5L2 7Z"/><path fill="none" d="m2 12 10 5 10-5M2 17l10 5 10-5"/>',
 0:'<circle cx="12" cy="12" r="9" fill="none"/><path d="M12 6v6l4 2" fill="none"/>'
}
export const orderMark=(mode:number)=>'<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.15" fill="currentColor">'+orderIcons[mode]+'</svg>'

export function setCard(s:Profile,i:number,n:number){
 const q=sets[i],absent=missingSlots(s,i)
 const headers=n===slots.length?'발동 중':!absent.length?'장착 가능':itemPool(s)<=i?routeHint(gates.gear[i],gates.gearSeconds[i]):'미보유 · '+absent.join(' ')
 return `<div class="set-panel${n===8?' live':''}"><div><b>${setMark(i)}${q.name}　${n} / 8</b><small>${q.title}</small></div>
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

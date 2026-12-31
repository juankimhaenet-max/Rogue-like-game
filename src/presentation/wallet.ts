import type {Profile} from '../meta'
import {scrollSummary} from './slotForge'
import {goals} from '../domain/goals'
import {claimable,itemFor,products,rewardFor,sum} from '../application/betaShop'
import {enough,need,purse,supports,withReward,type Goal} from '../domain/shopPlan'
import {equipmentDialog} from './gearStudio'
import {openDetail} from './dock'
import {lobbyIcon} from './lobbyArt'
import {payout} from './menuHeader'
import './wallet.css'

type Way='goals'|'pass'|'battle'|'shop'|'gear'|'currency'
const route=(id:Way,icon:string,title:string,subtitle:string)=>
 `<button data-way="${id}">${icon}<span>${title}<small>${subtitle}</small></span><b aria-hidden="true">›</b></button>`

export function wallet(s:Profile,g:Goal|undefined,go:(way:Way)=>void){
 const d=equipmentDialog(g?'재화 얻기':'내 재화')
 d.classList.add('fund-sheet')
 d.querySelector('[data-close]')!.setAttribute('aria-label','닫기')
 const balance=purse(s),missing=g&&need(g,balance)
 const rows=([['gold','골드','로비 강화 · 장비와 대원 성장'],['blue','다이아','대원 성장 · 장비 강화'],['red','레드다이아','유물 티켓 교환 · 대원 각성']] as const)
 .map(([k,name,desc])=>{
   if(g&&!g.cost[k])return ''
   const n=balance[k],deficit=missing?.[k]
   return `<div><span>${name}<small>${g?deficit?deficit.toLocaleString('ko-KR')+' 부족':'준비 완료':desc}</small></span>
    <strong>${n.toLocaleString('ko-KR')}${g?' / '+g.cost[k].toLocaleString('ko-KR'):''}</strong></div>`
 }).join('')
 const ready=goals(s).filter(t=>t.ready),prizes=claimable(s)
 const packs=products.filter(r=>rewardFor(s,r.id)&&(!g||supports(s,g,r)))
 const complete=g&&packs.find(r=>enough(need(g,withReward(balance,r))))
 const preview=complete?complete.name+' 하나로 충족':g&&packs.length?'부족한 재화 일부 보충':packs.length?'성장 팩과 꾸미기 미리보기':'꾸미기와 수령 내역 보기'
 const money=(r:ReturnType<typeof sum>)=>'<span class="pay-row">'+payout(r.gold,r.blue,r.red)+'</span>'
 d.insertAdjacentHTML('beforeend',`
   ${g?'<div class="fund-target">'+g.title+'<small>보유 / 필요</small></div>':''}
   <div class="fund-ledger">${rows}${g?'':'<div><span>무기 부품<small>장비 분해로 획득 · 고유 무기 강화</small></span><strong>'+s.armory.parts.toLocaleString('ko-KR')+'</strong></div>'}</div>
   ${g?'':'<div class="scroll-summary" aria-label="부위 스크롤">'+scrollSummary(s.smith.scrolls)+'</div>'}
   <div class="fund-links">
   ${missing&&!enough(missing)?route('currency',lobbyIcon('coins'),'재화 충전','골드 · 다이아 · 레드다이아 0원 구매'):''}
   ${route('goals',lobbyIcon('cup'),ready.length?'업적 보상 '+ready.length+'개 확인':'업적 보러 가기',ready.length?money(sum(ready)):'일일 임무와 누적 목표 달성')}
   ${prizes.length?route('pass',lobbyIcon('bag'),'러시 패스 '+prizes.length+'개 확인',money(sum(prizes.map(id=>itemFor(id)!)))):''}
   ${route('battle',lobbyIcon('cross'),'전투 시작','생존과 보스 처치로 보상 획득')}
   ${!g?route('gear',lobbyIcon('bolt'),'장비 관리','장비 분해로 부위 스크롤과 부품 획득'):''}
   ${route('shop',lobbyIcon('bag'),packs.length?'0원 체험 팩 비교':'베타 상점',preview)}
   </div>`)
 d.querySelectorAll<HTMLButtonElement>('[data-way]').forEach(b=>b.onclick=()=>{
  d.close()
  go(b.dataset.way as Way)
 })
 openDetail(d)
 d.querySelector<HTMLElement>('[data-close]')?.focus({preventScroll:true})
}

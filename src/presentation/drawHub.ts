import {clearNewBadge} from './skillBadges'
import {reviewSkills} from '../application/summon'
import type {Profile} from '../meta'
import type {Prize} from '../application/relicDraw'
import {totalOwned} from '../domain/relics'
import relics from '../data/relics.json'
import {canProgress,drawConfig,moveCatalog,rollSize,titles,type DrawTab,type DrawReceipt,type Pool} from '../domain/summons'
import {menuHeader,syncWallet} from './menuHeader'
import {detailSheet,exhibit} from './relicExhibit'
import {relicPane} from './relicDrawRoom'
import {gearArt} from '../gearArt'
import {portrait} from '../render'
import {moveArt} from './autoArt'
import {destination,drawHint,inspectPrize,price,rateStrip,redIcon,report,showcase,showPoolHistory,showPoolOdds,status} from './drawCatalog'
import {cue} from './audio'
import {commonCount,commonDeck,commonTier} from './sharedView'
import {connectHighlight} from './highlight'
import './drawHub.css'

export type DrawVisit={tab:DrawTab;receipt?:DrawReceipt}
type Actions={
 persist:()=>boolean|undefined
 shop:(k:DrawTab)=>void
 collection:(k:DrawTab,id?:number)=>void
 relic:(n:number)=>Prize[]|undefined
 roll:(k:Pool,n:number)=>DrawReceipt|undefined
}
const tabs:DrawTab[]=['relic','crew','skill','gear']
const icon=(k:DrawTab)=>k==='relic'?exhibit(9):k==='crew'?'<img alt="" src="'+portrait(0)+'">':k==='skill'?moveArt(1,3):k==='shared'?commonDeck:gearArt(14)

export function drawHub(panel:HTMLElement,s:Profile,visit:DrawVisit,actions:Actions){
 let sync:(()=>void)|undefined
 function select(tab:DrawTab){
  if(tab!==visit.tab)visit.receipt=undefined
  visit.tab=tab
  panel.hidden=false
  panel.className='draw-room archive-room rush-panel'
  const page=tab==='gear'?'equipment':tab==='skill'||tab==='shared'?'skills':'vault'
  const caption=tab==='relic'?'수집 '+totalOwned(s)+' / '+relics.length:status(s,tab)
  panel.innerHTML=`<article data-draw-tab="${tab}">${menuHeader(page,titles[tab]+' 뽑기',caption,s)}
   <div class="draw-tabs" role="group" aria-label="뽑기 종류">${tabs.map(k=>`<button data-pool="${k}" aria-label="${titles[k]} 뽑기" aria-pressed="${k===tab||tab==='shared'&&k==='skill'}">${icon(k)}<b>${titles[k]}</b></button>`).join('')}</div>
   <div class="summon"></div></article>`
  panel.querySelectorAll<HTMLButtonElement>('[data-pool]').forEach((b,i)=>b.onclick=()=>{
   if(b.getAttribute('aria-pressed')!=='true'&&b.isConnected&&!panel.inert)select(tabs[i])
  })
  sync=undefined
  if(tab==='relic')relicPane(panel,s,()=>actions.collection(tab),()=>actions.shop(tab),actions.relic)
  else sync=poolPane(panel,s,tab,actions,visit,select)
 }
 select(visit.tab)
 return ()=>sync?.()
}

function poolPane(panel:HTMLElement,s:Profile,k:Pool,actions:Actions,visit:DrawVisit,select:(tab:DrawTab)=>void){
 const body=panel.querySelector<HTMLElement>('.summon')!,cost=drawConfig[k].price
 const title=titles[k]+' 뽑기',skillSwitch=k==='skill'||k==='shared'
 let busy=false,stamp=''
 const state=()=>[s.core,s.run.best,s.run.pilot,status(s,k),drawHint(s,k),...s.crew.map(c=>c.lv+'-'+c.star)].join('/')
 const click=(key:string,fn:()=>void)=>{
  const b=body.querySelector<HTMLButtonElement>('[data-'+key+']')!
  b.onclick=()=>{if(b.isConnected&&!b.disabled&&!panel.inert)fn()}
 }
 function showReceipt(r:DrawReceipt){
  visit.receipt=r
  syncWallet(panel,s)
  panel.querySelector('.menu-caption')!.textContent=status(s,k)
  body.innerHTML=report(s,k,r)
  connectHighlight(body,'[data-award]')
  body.scrollTop=0
  const joined=r.items.find(p=>p.level===1&&!p.refund)
  const best=k==='shared'?r.items.reduce((a,b)=>commonTier(b.id)>commonTier(a.id)?b:a).id:undefined
  click('collection',()=>actions.collection(k,k==='crew'?joined?.id:k==='shared'?best:undefined))
  setupDraw()
  click('dismiss',()=>render())
  body.querySelectorAll<HTMLButtonElement>('[data-award]').forEach((tile,i)=>tile.onclick=()=>{
   const p=r.items[i]
   if(skillSwitch&&reviewSkills(s,k,p.id,actions.persist)){
    // One batch can contain several copies of the same automatic skill.
    r.items.forEach((item,index)=>{
     if(item.id===p.id)body.querySelector('[data-award="'+index+'"] .skill-new')?.remove()
    })
   }
   if(k==='gear'&&p.uid&&s.bag.some(g=>g.uid===p.uid))actions.collection(k,p.uid)
   else if(k==='crew'||k==='shared')actions.collection(k,p.id)
   else inspectPrize(s,k,p.id,p)
  })
  body.querySelector<HTMLButtonElement>('[data-dismiss]')!.focus({preventScroll:true})
 }
 function render(message=''){
  visit.receipt=undefined
  stamp=state()
  syncWallet(panel,s)
  panel.querySelector('.menu-caption')!.textContent=status(s,k)
  const complete=!canProgress(s,k),multiple=rollSize(s,k)
  const button=(n:number)=>`<button class="roll-button" data-draw="${n}" aria-label="${title} ${n}회, 레드다이아 ${n*cost}개" ${complete||s.core<n*cost?'disabled':''}>
    <b>${n}회</b><span>${redIcon} ${price(n*cost)}</span></button>`
  const note=complete?(k==='shared'?'모든 공용 스킬을 해금했어요. 전투에서 조합해 보세요.':'모두 최고 단계에 도달했어요.'): s.core<cost?'1회에 레드다이아 '+price(cost-s.core)+'개 부족':drawHint(s,k)
  body.innerHTML=`<div class="draw-tools">
    <button data-collection>${destination[k]}</button><button data-odds>확률 정보</button><button data-log>뽑기 내역</button>
   </div>
   <div class="pool-show">
    ${skillSwitch?`<div class="skill-switch" role="group" aria-label="스킬 뽑기 선택">
     <button data-skill-pool="skill" aria-pressed="${k==='skill'}">자동 스킬 <small>${moveCatalog.length}종</small></button>
     <button data-skill-pool="shared" aria-pressed="${k==='shared'}">공용 스킬 <small>${commonCount(s)}</small></button>
    </div>`:`<div class="pool-head"><small>${k==='crew'?'동료 영입':'하이그레이드'}</small>
     <b>${k==='crew'?'함께 무대에 설 사람들':'가방을 빛낼 SR 이상 장비'}</b></div>`}
    ${showcase(s,k)}</div>
   <div class="pool-odds-line" ${k==='shared'?'aria-label="다음 1회 등급별 확률"':''}>${rateStrip(k,s)}</div>
   <div class="draw-bottom">
    <div class="ticket-balance"><span>${redIcon} 레드다이아 <b>${price(s.core)}</b></span>
      <button data-shop>0원 충전 ＋</button></div>
    <div role="status">${message||note}</div>
    <div class="draw-actions">${k==='shared'&&complete?'<button class="shared-done" data-open-book>진화 조합 보기　›</button>':button(1)+(multiple>1?button(multiple):'')}</div>
   </div>`
  click('collection',()=>actions.collection(k))
  if(k==='shared'&&complete)click('open-book',()=>actions.collection(k))
  click('shop',()=>actions.shop(k))
  click('odds',()=>showPoolOdds(s,k))
  click('log',()=>showPoolHistory(s,k))
  body.querySelectorAll<HTMLButtonElement>('[data-info]').forEach(b=>b.onclick=()=>{
   const id=Number(b.dataset.info)
   if(skillSwitch&&reviewSkills(s,k,id,actions.persist)){
    clearNewBadge(b,k==='shared'?'해금 완료':'')
   }
   inspectPrize(s,k,id)
  })
  body.querySelectorAll<HTMLButtonElement>('[data-skill-pool]').forEach(b=>b.onclick=()=>{
   if(b.isConnected&&!busy&&!panel.inert&&k!==b.dataset.skillPool)select(b.dataset.skillPool as DrawTab)
  })
  setupDraw()
 }
 function setupDraw(){
  body.querySelectorAll<HTMLButtonElement>('[data-draw]').forEach(b=>b.onclick=()=>{
   if(!b.isConnected||b.disabled||busy||panel.inert)return
   const n=Number(b.dataset.draw),paid=n*cost
   if(s.core<paid||!canProgress(s,k)){render();return}
   const d=detailSheet(title+' 확인',`<div class="draw-question pool-question">${icon(k)}
     <h3>${n}회 뽑을까요?</h3><b>${redIcon} 레드다이아 ${price(paid)}개 사용</b>
     <p>잔액 ${price(s.core)} → ${price(s.core-paid)}개</p>
     <p>${drawHint(s,k)}${k==='skill'?' · +'+drawConfig.skill.maxLevel+' 이후 중복은 '+drawConfig.skill.refund+'개 환급':''}</p>
     <button data-rates>확률 정보 ›</button>
     <div><button data-no>취소</button><button data-yes>${n}회 뽑기</button></div>
    </div>`)
   d.querySelector<HTMLButtonElement>('[data-rates]')!.onclick=()=>showPoolOdds(s,k)
   d.querySelector<HTMLButtonElement>('[data-no]')!.onclick=()=>d.close()
   const yes=d.querySelector<HTMLButtonElement>('[data-yes]')!
   yes.onclick=()=>{
    if(!d.open||d.inert||yes.disabled||busy||!b.isConnected)return
    yes.disabled=busy=true
    d.close()
    try{
     const r=actions.roll(k,n)
     if(!r){render('저장하지 못했어요. 레드다이아는 그대로예요.');return}
     const special=r.items.some(p=>!p.refund&&(k==='gear'?p.level>=4:k==='crew'?p.id===2:k==='shared'?commonTier(p.id)>1:!!p.overclock))
     cue(special?'legend':'reward',.54,.45,1,'draw',true)
     showReceipt(r)
    }finally{busy=false}
   }
  })
 }
 if(visit.receipt)showReceipt(visit.receipt)
 else render()
 return ()=>{
  // Idle income can change the wallet while a confirmation is open. Keep the
  // trigger alive until the player closes it. summon() rechecks the balance.
  if(!visit.receipt&&!busy&&body.isConnected&&stamp!==state()&&!panel.inert&&!document.querySelector('dialog[open]'))render()
 }
}

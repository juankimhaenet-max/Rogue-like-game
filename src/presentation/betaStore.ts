import {showServices,serviceTeaser} from './supplyShop'
import {mockEnabled} from '../application/growth'
import {gear,slots} from '../meta'
import {growthRules,dayKey} from '../domain/growth'
import {cue} from './audio'
import {rewardFrom} from './feedback'
import {dot} from './actionDots'
import {looks} from '../domain/identity'
import {displayLook,startPreview} from './fitting'
import {avatar} from './playerCard'
import type {Profile} from '../meta'
import {betaMinutes,priced,recordedValue,trialOnly,cashPack,products,progress,passSteps,readyPass,rewardFor,claimable,passPreview,sum,type BetaReward} from '../application/betaShop'
import {attachReport,menuHeader,payout} from './menuHeader'
import {packArt} from './storeArt'
import {lobbyIcon} from './lobbyArt'
import {destination,enough,fundsText,need,purse,trainingGoal,withReward,type Funds,type Goal} from '../domain/shopPlan'
import {statCap} from '../domain/training'
import {packImpact,goalLink,passLink,walletChange} from './storeGuide'
import {ticketOffer} from '../domain/relics'
import {ticketStock,ticketCheckout,ticketSlip,ticketDelta} from './relicTickets'
import {showRelicOdds} from './relicDrawRoom'
import {titles,type DrawTab} from '../domain/summons'
import {currencyStock,cashCheckout,cashDelta} from './currencyStore'
import './betaStore.css'
import './shopGuide.css'

export const storefront='<svg viewBox="0 0 52 52" aria-hidden="true" stroke="#160932" stroke-width="3" stroke-linejoin="round"><path fill="#ffd44d" d="M8 19H44V45H8Z"/><path fill="#543884" d="M14 27H25V45H14Z"/><path fill="#86faff" d="M30 27H39V36H30Z"/><path fill="#ff486c" d="M9 6H43L49 18Q48 28 38 21Q33 27 26 21Q19 27 14 21Q4 28 3 18Z"/><path fill="#fff8d9" stroke="none" d="M17 8H23L22 18Q20 24 14 20ZM29 8H35L38 20Q32 24 30 18Z"/></svg>'

const prizes=(a:number[])=>'<div class="pay-row prizes">'+payout(a[0],a[1],a[2])+'</div>'
const value=(r:Pick<BetaReward,'gold'|'blue'|'red'>)=>prizes([r.gold,r.blue,r.red])
function tracks(s:Profile){
 return passSteps.map((step,i)=>{
  const n=Math.min(step.target,progress(s,step.stat))
  const rewards=(['free','plus'] as const).map(track=>{
   const id='track-'+i+'-'+track,paid=s.beta.claims.includes(id),active=!!rewardFor(s,id)
   const label=paid?'받음':active?'받기':track==='plus'&&!s.beta.unlocked?'플러스 전용':'진행 중'
   return `<button class="track-${track}" data-claim-beta="${id}" aria-label="${step.name} ${track==='plus'?'플러스':'기본'} ${label}" ${active?'':'disabled'}>
     ${value(priced(s,id)!)}<b>${label}</b></button>`
  }).join('')
  return `<div class="pass-step"><div><b>${step.name}</b><small>${n} / ${step.target}${step.stat==='best'||step.stat==='seconds'?'초':''}</small><progress value="${n}" max="${step.target}" aria-label="${step.name}"></progress></div>${rewards}</div>`
 }).join('')
}
function receiptHistory(s:Profile){
 const history=s.beta.history
 const cards=history.map(({id,at,paidRed,gold,red})=>{
  const item=recordedValue({id,at,gold,red})
  const date=new Date(at).toLocaleString('ko-KR',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})
  const ticket=ticketOffer(id)
  if(ticket)return ticketSlip(ticket,date,paidRed)
  const cosmetic=looks.findIndex(l=>l.id===id)
  return `<div class="shop-slip"><div><b>${item.name}</b><small>${date}</small></div>${cosmetic>=0?avatar(s,cosmetic,cosmetic+1):value(item)}<strong>${id.startsWith('track-')?'수령':'0원'}</strong></div>`
 }).join('')
 return `<div class="beta-notice">계정별 최근 36건 · 베타 체험과 보상 수령 기록<br>모든 체험은 무료이며 실제 결제는 없습니다.</div>
 ${cards||'<div class="shop-empty">'+lobbyIcon('bag')+'<b>아직 새 수령 기록이 없어요</b><small>체험하거나 패스 보상을 받으면 여기에 남아요.</small></div>'}`
}
function passValue(s:Profile){
 const preview=passPreview(s)
 return `<div class="pass-value"><b>플러스 보상 · ${preview.count}/${passSteps.length} 달성</b>
 <div>지금 열린 보상${preview.count?value(preview.earned):'<strong>첫 목표 달성 시 개방</strong>'}</div>
 <div>전체 보상${value(preview.total)}</div>
 <small>현재 분당 수입 기준 예상치예요. 골드는 수령할 때 정해지며 구매 즉시 지급분은 별도예요.</small></div>`
}
export type Visit={tab?:'shop'|'looks'|'pass'|'tickets'|'currency',offer?:string,goal?:Goal,frame?:number,report?:()=>void,fromDraw?:DrawTab}
type Navigation=Visit&{commit:()=>boolean,draw:()=>void,back:(g:Goal)=>void,editor:()=>void,wallet:()=>void,exit:()=>void}
export function betaStore(panel:HTMLElement,s:Profile,buy:(id:string,slot?:number)=>BetaReward|undefined,wear:(h:number,mode:'toggle'|'both')=>boolean,visit:Navigation){
 const {tab:initial='shop',goal:g,back,frame}=visit
 const lobbyGoal=()=>{
  const i=s.up.findIndex((n,i)=>n<statCap(i))
  return i<0?undefined:trainingGoal(s,i,1)
 }
 let receipt:Funds|undefined
 let tab:string=initial,position=0,day='',last='',review=cashPack(visit.offer??'')?.id??'',completed:BetaReward|undefined
 let direct=!!review
 let h=frame&&frame<4?frame-1:s.run.pilot,on=true
 panel.className='rush-panel beta-store'
 panel.hidden=false
 const state=()=>tab==='tickets'?[s.core,s.relicTickets].join('/'):[s.best,s.wins,s.run.best,s.seconds,s.beta.claims.length,s.gold,s.alloy,s.core].join('/')
 function pack(i:number){
  const item={...products[i],...priced(s,products[i].id)!},available=!!rewardFor(s,item.id)
  const impact=available&&(i<2||g)?packImpact(s,item,g):''
  const perk=i===2?'러시 크루 칭호 + 테두리':!available?item.daily?'내일 다시 받을 수 있어요':'계정에 지급했어요':impact||item.description
  const detail=i===2?'<small>'+(impact||('플러스 '+passPreview(s).count+'/'+passSteps.length+'단계 달성'))+'</small>':''
  return `<div class="pack tier-${i}">${packArt(i)}<div><small>${item.daily?'하루 1회 · 한국 자정 초기화':'계정당 1회'}</small><b>${item.name}</b><div class="pack-perk">${!mockEnabled()&&!s.beta.claims.includes(item.id)?'모의 구매는 로컬 게스트 전용':item.id==='starter'&&available?'R 장비 선택 · 재료 · 오로라 컴파일':perk}</div>${detail}${value(item)}</div>
    <button class="primary" data-offer="${item.id}" aria-label="${item.name} ${available?'0원 체험':'보유 중'}" ${available?'':'disabled'}>${available?'체험<br>0원':!mockEnabled()&&!s.beta.claims.includes(item.id)?'준비 중':i===2?'활성화':'수령 완료'}</button></div>`
 }
 function passPage(){
  const ids=claimable(s),total=sum(ids.map(id=>priced(s,id)!))
  const intro=s.beta.unlocked?'<div class="pass-active">플러스 활성화 · 프로필 편집에서 러시 크루 칭호 사용 가능</div>':pack(2)+passValue(s)
  const batch=ids.length?`<div class="pass-batch">${value(total)}<button class="primary" data-claim-beta="collect">${ids.length===1?'1개 받기':ids.length+'개 모두 받기'}</button></div>`:''
  return batch+'<div class="beta-notice">달성 기록 소급 적용 · 수령 시점 분당 골드 × 기본 '+growthRules.goldMinutes.free+'분 / 플러스 '+growthRules.goldMinutes.plus+'분</div>'+intro+'<div class="track-header"><b>기본</b><b>플러스</b></div>'+tracks(s)
 }

 function checkout(order:BetaReward,confirm:boolean){
  if(confirm&&trialOnly(order.id)&&!mockEnabled())return '<div class="checkout"><div class="order-body"><h3>'+order.name+'</h3><p>모의 구매는 로컬 게스트에서만 가능해요. 연결된 계정과 공개판에는 체험 재화를 지급하지 않습니다.</p></div><div class="order-actions"><button data-cancel>돌아가기</button></div></div>'
  const cash=cashPack(order.id)
  if(cash)return cashCheckout({...cash,gold:order.gold},confirm,confirm?purse(s):receipt!,direct,
   direct&&visit.fromDraw?titles[visit.fromDraw]+' 뽑기로 돌아가기':undefined)
  const ticket=ticketOffer(order.id)
  if(ticket)return ticketCheckout(s,ticket,confirm)
  const extra=looks.findIndex(l=>l.id===order.id),pass=order.id==='pass'
  const art=extra>=0?avatar(s,extra,extra+1):confirm?packArt(products.findIndex(p=>p.id===order.id)):lobbyIcon('cup')
  const before=confirm?purse(s):receipt!,after=withReward(before,order)
  const impact=g?packImpact(s,order,g):''
  const items=extra>=0?'<div class="try-note">'+looks[extra].effect+'<br>'+looks[extra].title+' · 의상과 무기 배색, 잔상과 처치 효과, 칭호와 테두리 · 능력치 동일</div>':
    '<div class="immediate">'+(confirm?'즉시 받는 보상':'받은 보상')+value(order)+'</div>'+walletChange(before,after)+
    (g?'<div class="try-note">'+g.title+' · '+(confirm?impact:enough(need(g,after))?'준비 완료':fundsText(need(g,after))+' 부족')+'</div>':'')+
    (pass?(confirm?passValue(s):'<div class="try-note">플러스 개방 · 러시 크루 칭호 획득<br>받을 수 있는 패스 보상 '+claimable(s).length+'개</div>'):'')
  const done=extra>=0?'<button class="primary" data-apply-now>연출과 칭호 바로 적용</button>':
   pass&&!g?'':g||lobbyGoal()?'<button class="primary" data-use>'+(g?destination(g):'로비 강화')+' 가기 ›</button>':''
  const close=pass?'패스 보상 보기':extra>=0?'나중에 적용':'확인'
  return `<div class="checkout" data-state="${confirm?'review':'earned'}" role="region" aria-label="베타 결제">
   <div class="order-body">
    <div class="order-head">${art}<div><h3>${confirm?'베타 결제 확인':'체험 완료'}</h3><b>${order.name}</b></div></div>
    ${items}
    ${confirm&&betaMinutes(order.id)?'<div class="try-note">구매 시점 로비 골드 '+betaMinutes(order.id)+'분 분량</div>':''}
    ${order.id==='starter'?'<div class="try-note">오로라 컴파일 연출과 칭호 · 무기 부품 '+growthRules.starter.parts+'<br>R 장비 1개와 같은 부위 스크롤 '+growthRules.starter.scrolls+'장 '+(confirm?'<select aria-label="첫 장비 부위" data-starter>'+slots.map((n,i)=>'<option value="'+i+'">'+n+' · '+gear.find(g=>g.set===0&&g.slot===i)!.name+'</option>').join('')+'</select>':gear[order.gearId??0].name)+'</div>':''}
    ${confirm&&trialOnly(order.id)?'<div class="try-note">체험 후에는 이 기기에만 저장됩니다. 계정 이전 불가</div>':''}
   </div>
   <div class="order-actions">
    <div class="total">베타 무료 · 실결제 0원</div>
    <p>${confirm?'결제 수단 없이 체험해요. 청구나 자동 갱신은 없어요.':'베타 보상을 받았어요. 실제 청구는 없어요.'}</p>
    ${confirm?'<button class="primary" data-confirm>0원으로 체험하기</button><button data-cancel>취소</button>':
    done+'<button '+(done?'':'class="primary"')+' data-cancel>'+close+'</button>'}
   </div></div>`
 }
 function render(message=''){
  day=dayKey();last=state()
  const order=priced(s,review)||completed

  const shop=()=>{
   const owned=s.beta.claims.includes(looks[h].id)
   const look=`<button class="featured-look" data-tab="looks">${avatar(s,h,h+1)}<div><small>${owned?'보유한 연출 · 칭호':'대원별 연출 · 미리보기'}</small><b>${looks[h].name}</b></div><strong>${owned?'꾸미기':'입어 보기'} ›</strong></button>`
   const notice='<div class="beta-notice">현재 보유 재화를 포함해 계산한 예시예요.<br>베타 전용 · 실제 결제와 정기 구독은 없어요.</div>'
   const packs=products.map((_,i)=>pack(i)).join('')
   return (g?packs+passLink(s)+look:passLink(s)+serviceTeaser()+look+packs)+(g?serviceTeaser():'')+notice
  }
  const returnLink=g?goalLink(s,g):frame?'<button class="back-editor" data-editor>‹ 프로필 편집으로 돌아가기</button>':''
  const tabs=[['shop','상품'],['currency','재화'],['tickets','티켓'],['looks','꾸미기'],['pass','러시 패스'],['history','내역']]
  const content=order?checkout(order,!!review):
   '<nav>'+tabs.map(([k,label])=>`<button data-tab="${k}" aria-label="${label}" aria-pressed="${tab===k}" class="${tab===k?'selected':''}">${k==='pass'?'<span class="pass-prefix">러시 </span>패스':label}</button>`).join('')+'</nav>'+returnLink+
   '<div class="stock">'+(tab==='currency'?currencyStock(s):tab==='tickets'?ticketStock(s):tab==='pass'?passPage():tab==='looks'?displayLook(s,h,on):tab==='history'?receiptHistory(s):shop())+'</div>'
  panel.innerHTML='<article>'+menuHeader('shop','베타 상점',mockEnabled()?'로컬 게스트 · 모의 구매 0원':'모의 구매 비활성 · 패스와 교환',s)+(message?'<div role="status">'+message+'</div>':'')+content+'</article>'
  if(!order){
   // The bottom shortcut remains reachable while viewing the lowest offers.
   if(tab==='tickets'&&!g){
    const jump=panel.querySelector<HTMLButtonElement>('.ticket-account [data-to-draw]')!
    jump.classList.add('footer-jump')
    jump.textContent='유물 뽑기로　›'
    panel.append(jump)
   }
   attachReport(panel,visit.report)
   if(readyPass(s))panel.querySelectorAll<HTMLElement>('[data-tab=pass],[data-show-pass],[data-claim-beta]:enabled')
    .forEach(b=>dot(b,'받을 러시 패스 보상 있음'))
  }
  const stock=panel.querySelector<HTMLElement>('.stock')
  if(stock)stock.scrollTop=position
  // A header shortcut inside the store keeps the tab, goal and scroll position.
  panel.querySelector<HTMLElement>('.wallet-line')!.onclick=e=>{
   const id=(e.target as Element).closest<HTMLElement>('[data-recharge]')?.dataset.recharge
   if(!id||!cashPack(id))return
   e.stopPropagation()
   if(stock)position=stock.scrollTop
   review=id;completed=undefined;render()
  }
  const canvas=panel.querySelector<HTMLCanvasElement>('.look-demo')
  if(canvas)startPreview(canvas,s,h,on)
  panel.querySelectorAll<HTMLButtonElement>('button:not(.back-report)').forEach(b=>b.onclick=()=>{
   if(!b.isConnected||b.disabled)return
   const {tab:next,offer,claimBeta,look}=b.dataset
   if(stock)position=stock.scrollTop
   if(b.hasAttribute('data-services')){showServices(s,visit.commit);return}
   if(b.hasAttribute('data-wallet')){visit.wallet();return}
   if(b.hasAttribute('data-ticket-odds')){showRelicOdds(s);return}
   if(b.hasAttribute('data-to-draw')){visit.draw();return}
   if(b.hasAttribute('data-editor')){visit.editor();return}
   if(b.hasAttribute('data-use')||b.hasAttribute('data-go-back')){
    const goal=g??lobbyGoal()
    if(goal)back(goal)
    return
   }
   if(b.hasAttribute('data-show-pass')){tab='pass';position=0}
   if(next){tab=next;position=0;direct=false;review='';completed=undefined}
   if(look!==undefined){h=Number(look);on=true}
   if(b.hasAttribute('data-try'))on=!on
   if(offer)review=offer
   if(b.hasAttribute('data-cancel')){
    if(completed?.id==='pass'){tab='pass';position=0}
    review='';completed=undefined
    if(direct){direct=false;render();visit.exit();return}
   }
   if(b.matches('[data-effects],[data-style],[data-apply-now]')){
    const mode=b.hasAttribute('data-effects')?'toggle':'both'
    if(!wear(h,mode)){render('보유 상태와 저장 공간을 확인해 주세요.');return}
    completed=undefined;on=s.identity.effects[h]
    render(mode==='both'?'연출과 프로필 칭호를 적용했어요.':on?'연출을 켰어요.':'연출을 껐어요.')
    return
   }
   if(claimBeta||b.hasAttribute('data-confirm')){
    b.disabled=true
    const showGain=rewardFrom(b,s)
    receipt=purse(s)
    const paid=buy(claimBeta||review,Number(panel.querySelector<HTMLSelectElement>('[data-starter]')?.value??0))
    review=''
    if(!paid){direct=false;render('지급되지 않았어요. 보유량과 저장 공간을 확인해 주세요.');return}
    if(claimBeta)render(paid.name+' · '+fundsText(paid)+' 수령')
    else{completed=paid;render()}
    if(ticketOffer(paid.id))cue('collect',.5,.4)
    else showGain(claimBeta?'보상 수령!':cashPack(paid.id)?paid.name+' 충전 완료!':'베타 보상 획득!')
    return
   }
   render()
  })
 }
 render()
 return ()=>{
  // Idle rewards can arrive while a confirmation is open. Keep the amount
  // accurate without replacing a confirmation button under the player's thumb.
  if(review&&last!==state()){
   last=state()
   const ticket=ticketOffer(review)
   if(ticket){
    const delta=panel.querySelector('.ticket-delta')
    if(delta)delta.outerHTML=ticketDelta(s,ticket,true)
    return
   }
   const cash=cashPack(review)
   if(cash){
    const delta=panel.querySelector('.cash-delta')
    if(delta)delta.outerHTML=cashDelta({...cash,gold:priced(s,review)!.gold},purse(s))
    return
   }
   const order=priced(s,review)
   if(!order||!panel.querySelector('.order-change'))return
   const money=purse(s)
   panel.querySelector('.order-change')!.outerHTML=walletChange(money,withReward(money,order))
   const note=panel.querySelector('.try-note')
   if(g&&note)note.textContent=g.title+' · '+packImpact(s,order,g)
   const plus=panel.querySelector('.pass-value')
   if(plus)plus.outerHTML=passValue(s)
  }
  if(review||completed||tab==='looks'||tab==='history')return
  if(last!==state()||day!==dayKey()){
   position=panel.querySelector('.stock')?.scrollTop||0;render()
  }
 }
}

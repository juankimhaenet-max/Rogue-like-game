import {looks} from '../domain/identity'
import {displayLook,startPreview} from './fitting'
import {avatar} from './playerCard'
import type {Profile} from '../meta'
import {products,progress,passSteps,readyPass,rewardFor,claimable,itemFor,passPreview,sum,type BetaReward} from '../application/betaShop'
import {menuHeader,payout} from './menuHeader'
import {packArt} from './storeArt'
import {lobbyIcon} from './lobbyArt'
import './betaStore.css'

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
     ${prizes(step[track])}<b>${label}</b></button>`
  }).join('')
  return `<div class="pass-step"><div><b>${step.name}</b><small>${n} / ${step.target}${step.stat==='best'||step.stat==='seconds'?'초':''}</small><progress value="${n}" max="${step.target}" aria-label="${step.name}"></progress></div>${rewards}</div>`
 }).join('')
}
function receiptHistory(s:Profile){
 const history=s.beta.history
 const cards=history.map(({id,at})=>{
  const item=itemFor(id)!
  const date=new Date(at).toLocaleString('ko-KR',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})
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
 <small>지난 구간도 받을 수 있어요. 자동 갱신 없이 한 번만 열어요.</small></div>`
}
export function betaStore(panel:HTMLElement,s:Profile,buy:(id:string)=>BetaReward|undefined,wear:(h:number,mode:'toggle'|'both')=>boolean){
 let tab='shop',position=0,day='',last='',review='',completed:BetaReward|undefined
 let h=s.run.pilot,on=true
 panel.className='rush-panel beta-store'
 panel.hidden=false
 const state=()=>[s.best,s.wins,s.run.best,s.seconds,s.beta.claims.length].join('/')
 function pack(i:number){
  const item=products[i],available=!!rewardFor(s,item.id)
  const perk=i===2?'러시 크루 칭호 + 타이틀 테두리':item.description
  const detail=i===2?'<small>즉시 지급 + 패스 '+passSteps.length+'단계</small>':''
  return `<div class="pack tier-${i}">${packArt(i)}<div><small>${item.daily?'하루 1회 · 기기 자정 초기화':'계정당 1회'}</small><b>${item.name}</b><div>${perk}</div>${detail}${value(item)}</div>
    <button class="primary" data-offer="${item.id}" aria-label="${item.name} ${available?'0원 체험':'보유 중'}" ${available?'':'disabled'}>${available?'체험<br>0원':i===2?'활성화':'수령 완료'}</button></div>`
 }
 function passPage(){
  const ids=claimable(s),total=sum(ids.map(id=>itemFor(id)!))
  const intro=s.beta.unlocked?'<div class="pass-active">플러스 활성화 · 프로필 편집에서 러시 크루 칭호 사용 가능</div>':pack(2)+passValue(s)
  const batch=ids.length?`<div class="pass-batch">${value(total)}<button class="primary" data-claim-beta="collect">${ids.length}개 모두 받기</button></div>`:''
  return intro+batch+'<div class="track-header"><b>기본</b><b>플러스</b></div>'+tracks(s)
 }
 function checkout(order:BetaReward,confirm:boolean){
  const extra=looks.findIndex(l=>l.id===order.id)
  const art=extra>=0?avatar(s,extra,extra+1):confirm?packArt(products.findIndex(p=>p.id===order.id)):lobbyIcon('cup')
  const items=extra>=0?'<div class="try-note">'+looks[extra].effect+'<br>'+looks[extra].title+' 칭호와 테두리 · 능력치 동일</div>':
    value(order)+(order.id==='pass'?(confirm?passValue(s):'<div class="try-note">플러스 개방 · 프로필에서 러시 크루 장착 가능</div>'):'')
  const done=extra>=0?'<button class="primary" data-apply-now>연출과 칭호 바로 적용</button>':''
  return `<div class="checkout" role="region" aria-label="베타 결제">${art}
   <h3>${confirm?'베타 결제 확인':'체험 완료'}</h3><b>${order.name}</b>${items}
   <div class="total">베타 무료 · 실결제 0원</div>
   <p>${confirm?'결제 수단 없이 테스트 보상을 받습니다.<br>실제 청구나 자동 갱신은 없습니다.':'보상을 받았습니다. 실제 청구는 없습니다.'}</p>
   ${confirm?'<button class="primary" data-confirm>0원으로 체험하기</button><button data-cancel>취소</button>':
   done+'<button '+(done?'':'class="primary"')+' data-cancel>'+(order.id==='pass'?'패스 보상 보기':done?'나중에 적용':'확인')+'</button>'}</div>`
 }
 function render(message=''){
  day=new Date().toDateString();last=state()
  const order=itemFor(review)||completed
  const shop=()=>`<button class="featured-look" data-tab="looks">${avatar(s,h,h+1)}<div><small>대원별 연출 · 미리보기</small><b>${looks[h].name}</b></div><strong>입어 보기 ›</strong></button>`+
   products.map((_,i)=>pack(i)).join('')+
   '<div class="beta-notice">모든 상품은 무료 테스트용입니다.<br>실제 결제나 구독이 없으며 수령 내역은 베타용으로만 저장됩니다.</div>'
  const tabs=[['shop','상품'],['looks','꾸미기'],['pass','러시 패스'],['history','내역']]
  const content=order?checkout(order,!!review):
   '<nav>'+tabs.map(([k,label])=>`<button data-tab="${k}" aria-pressed="${tab===k}" class="${tab===k?'selected':''}">${label}${k==='pass'&&readyPass(s)?'<i aria-label="받을 보상 있음"></i>':''}</button>`).join('')+'</nav>'+
   '<div class="stock">'+(tab==='pass'?passPage():tab==='looks'?displayLook(s,h,on):tab==='history'?receiptHistory(s):shop())+'</div>'
  panel.innerHTML='<article>'+menuHeader('shop','베타 상점','베타 무료 · 실결제 0원',s)+(message?'<div role="status">'+message+'</div>':'')+content+'</article>'
  const stock=panel.querySelector<HTMLElement>('.stock')
  if(stock)stock.scrollTop=position
  const canvas=panel.querySelector<HTMLCanvasElement>('.look-demo')
  if(canvas)startPreview(canvas,s,h,on)
  panel.querySelectorAll<HTMLButtonElement>('button').forEach(b=>b.onclick=()=>{
   if(!b.isConnected||b.disabled)return
   const {tab:next,offer,claimBeta,look}=b.dataset
   if(stock)position=stock.scrollTop
   if(next){tab=next;position=0}
   if(look!==undefined){h=Number(look);on=true}
   if(b.hasAttribute('data-try'))on=!on
   if(offer)review=offer
   if(b.hasAttribute('data-cancel')){
    if(completed?.id==='pass'){tab='pass';position=0}
    review='';completed=undefined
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
    const paid=buy(claimBeta||review)
    review=''
    if(!paid){render('보상 상태와 저장 공간을 확인해 주세요.');return}
    if(claimBeta){render(paid.name+' · 수령 완료');return}
    completed=paid
   }
   render()
  })
 }
 render()
 return ()=>{
  if(review||completed||tab==='looks'||tab==='history')return
  if(last!==state()||day!==new Date().toDateString()){
   position=panel.querySelector('.stock')?.scrollTop||0;render()
  }
 }
}

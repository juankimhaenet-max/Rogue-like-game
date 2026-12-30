import type {Profile} from '../meta'
import {products,progress,passSteps,readyPass,rewardFor} from '../application/betaShop'
import {menuHeader,payout} from './menuHeader'
import {glyph} from '../vault'
import {lobbyIcon} from './lobbyArt'
import './betaStore.css'

export const storefront='<svg viewBox="0 0 52 52" aria-hidden="true" stroke="#160932" stroke-width="3" stroke-linejoin="round"><path fill="#ffd44d" d="M8 19H44V45H8Z"/><path fill="#543884" d="M14 27H25V45H14Z"/><path fill="#86faff" d="M30 27H39V36H30Z"/><path fill="#ff486c" d="M9 6H43L49 18Q48 28 38 21Q33 27 26 21Q19 27 14 21Q4 28 3 18Z"/><path fill="#fff8d9" stroke="none" d="M17 8H23L22 18Q20 24 14 20ZM29 8H35L38 20Q32 24 30 18Z"/></svg>'

type Reward=NonNullable<ReturnType<typeof rewardFor>>
export function betaStore(panel:HTMLElement,s:Profile,buy:(id:string)=>Reward|undefined){
 let pass=false,position=0,day='',last='',review='',completed:Reward|undefined
 panel.className='rush-panel beta-store'
 panel.hidden=false
 const state=()=>[s.best,s.wins,s.run.best,s.seconds,s.beta.claims.length].join('/')
 const prizes=(a:number[])=>'<div class="pay-row prizes">'+payout(a[0],a[1],a[2])+'</div>'
 const value=(item:Reward)=>prizes([item.gold,item.blue,item.red])
 const packArt=(i:number)=>'<div class="pack-art">'+glyph([0,22,18][i])+'</div>'
 const pack=(i:number)=>{
  const item=products[i],available=!!rewardFor(s,item.id)
  return '<div class="pack tier-'+i+'">'+packArt(i)+'<div><small>'+(item.daily?'하루 1회 · 자정 초기화':'계정당 1회')+'</small><b>'+item.name+'</b><div>'+item.description+'</div>'+value(item)+'</div>'+
   '<button class="primary" data-offer="'+item.id+'" '+(available?'':'disabled')+'>'+(available?'체험<br>0원':i===2?'활성화':'수령 완료')+'</button></div>'
 }
 const tracks=()=>passSteps.map((step,i)=>{
  const n=Math.min(step.target,progress(s,step.stat))
  const rewards=(['free','plus'] as const).map(track=>{
   const id='track-'+i+'-'+track,paid=s.beta.claims.includes(id),active=!!rewardFor(s,id)
   return '<button class="track-'+track+'" data-claim-beta="'+id+'" '+(active?'':'disabled')+'>'+prizes(step[track])+
    '<b>'+(paid?'받음':active?'받기':track==='plus'&&!s.beta.unlocked?'플러스 전용':'진행 중')+'</b></button>'
  }).join('')
  return '<div class="pass-step"><div><b>'+step.name+'</b><small>'+n+' / '+step.target+(step.stat==='best'||step.stat==='seconds'?'초':'')+'</small></div>'+rewards+'</div>'
 }).join('')
 function render(message=''){
  day=new Date().toDateString();last=state()
  const item=products.find(p=>p.id===review)
  let content=''
  if(item||completed){
   const order=(item||completed)!
   content='<div class="checkout" role="region" aria-label="베타 결제">'+
    (item?packArt(products.indexOf(item)):lobbyIcon('cup'))+
    '<h3>'+(item?'베타 결제 확인':'체험 완료')+'</h3><b>'+order.name+'</b>'+value(order)+
    '<div class="total">베타 무료 · 실결제 0원</div>'+
    '<p>'+(item?'결제 수단 없이 테스트 보상을 받습니다.<br>실제 청구나 자동 갱신은 없습니다.':'보상을 받았습니다. 실제 청구는 없습니다.')+'</p>'+
    (item?'<button class="primary" data-confirm>0원으로 체험하기</button><button data-cancel>취소</button>':'<button class="primary" data-cancel>'+(order.id==='pass'?'패스 보상 보기':'확인')+'</button>')+'</div>'
  }else{
   content='<nav><button data-tab="shop" aria-pressed="'+!pass+'">상품</button><button data-tab="pass" aria-pressed="'+pass+'">러시 패스'+(readyPass(s)?' · 받기':'')+'</button></nav>'+
    (message?'<div role="status">'+message+'</div>':'')+
    '<div class="stock">'+(pass?
     (s.beta.unlocked?'<div class="pass-active">플러스 활성화 · 달성한 보상부터 받으세요</div>':pack(2))+
     '<div class="track-header"><b>기본</b><b>플러스</b></div>'+tracks():
     products.map((_,i)=>pack(i)).join('')+
     '<div class="beta-notice">모든 상품은 무료 테스트용입니다.<br>실제 결제나 구독이 없으며 구매 기록은 베타용으로만 저장됩니다.</div>')+'</div>'
  }
  panel.innerHTML='<article>'+menuHeader('vault','베타 상점','베타 무료 · 실결제 0원',s)+content+'</article>'
  const stock=panel.querySelector<HTMLElement>('.stock')
  if(stock)stock.scrollTop=position
  panel.querySelectorAll<HTMLButtonElement>('button').forEach(b=>b.onclick=()=>{
   const {tab,offer,claimBeta}=b.dataset
   if(stock)position=stock.scrollTop
   if(tab){pass=tab==='pass';position=0}
   if(offer)review=offer
   if(b.hasAttribute('data-cancel')){
    if(completed?.id==='pass'){pass=true;position=0}
    review='';completed=undefined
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
  if(review||completed)return
  if(last!==state()||day!==new Date().toDateString()){
   position=panel.querySelector('.stock')?.scrollTop||0;render()
  }
 }
}

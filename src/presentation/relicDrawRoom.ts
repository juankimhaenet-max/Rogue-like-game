import relics from '../data/relics.json'
import type {Profile} from '../meta'
import type {Prize} from '../application/relicDraw'
import {batch,drawChance,effectText,maxCopies,maxTier,progressOf,relicBands,refund,totalOwned,unfilled} from '../domain/relics'
import {exhibit,inspectRelic,stars,stepText,detailSheet,gradeBadge,gradeStyle,traitText} from './relicExhibit'
import {ticketIcon} from './relicTickets'
import {syncWallet} from './menuHeader'
import {walletGem} from './lobbyArt'
import {starRelic,connectHighlight} from './highlight'
import './relicDrawRoom.css'
import {cue} from './audio'

const num=(n:number)=>n.toLocaleString('ko-KR')
const backText=(amount:number)=>`<span class="relic-rebate"><i class="crimson-gem" aria-hidden="true">${walletGem}</i>+${num(amount)}</span>`
const rates=()=>relicBands.map(g=>`<span style="--tone:${g.color}">${gradeBadge(g.items[0].id)}${g.chance}%</span>`).join('')
export function showRelicOdds(s:Profile){
 const lines=relicBands.map(({code,chance,items})=>{
  const head=`<div class="chance-head" style="${gradeStyle(items[0].id)}">${gradeBadge(items[0].id)}<b>${code} 등급 합계</b><strong>${chance}%</strong></div>`
  return head+items.map(({id,short})=>{
   const capped=s.vault[id].copies===maxCopies
   return `<div class="effect-row" data-chance="${id}">${exhibit(id)}<b>${short}${capped?'<small>완성 · 레드다이아 +'+refund+'</small>':''}</b>
     <strong>${drawChance(id).toFixed(2)}%</strong></div>`
  }).join('')
 }).join('')
 detailSheet('뽑기 확률',`<p>티켓 1장당 유물 1개를 뽑아요. 10회도 매번 독립 추첨하며 확정 등급은 없어요. 같은 등급의 3종은 등장 확률이 같아요. ${maxTier}단계 유물을 다시 뽑으면 한 개당 레드다이아 ${refund}개를 받아요.</p>${lines}
  <p>개별 확률은 소수점 셋째 자리에서 반올림해 합계가 100%와 조금 다를 수 있어요.</p>`)
}
function drawHistory(s:Profile){
 const list=s.relicLog.map(({at,ids,refunds})=>{
  const date=new Date(at).toLocaleString('ko-KR',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})
  const total=refunds?.reduce((a,b)=>a+b,0)??0
  return `<div class="draw-record"><div><b>${ids.length}회 뽑기</b>${total?backText(total):''}<small>${date}</small></div>${[...new Set(ids)].map(id=>{
   const count=ids.filter(i=>i===id).length
   const paid=refunds?.filter((n,i)=>ids[i]===id&&n>0).length??0
   return `<span>${exhibit(id)}<span>${gradeBadge(id)}${relics[id].short} ×${count}${paid?'<small>페이백 '+paid+'회</small>':''}</span></span>`
  }).join('')}</div>`
 }).join('')
 detailSheet('뽑기 내역',list?'<p>최근 20건까지 보관해요.</p>'+list:'<div class="archive-empty">아직 뽑기 내역이 없어요.</div>')
}
function resultCard(p:Prize){
 const item=relics[p.id],tier=progressOf(p.copies)
 const tag=p.refund?'페이백':!p.before?'첫 획득':tier.maxed?'최고 단계':p.advanced?tier.level+'단계 달성':'중복 '+tier.filled+'/'+tier.need
 return `<button data-prize="${p.id}" data-rarity="${item.grade}" data-grade="${p.refund?'refund':p.advanced?'up':'copy'}" style="${gradeStyle(p.id)}">
  <span class="prize-art">${exhibit(p.id)}${gradeBadge(p.id)}</span><div><small>${tag}</small><b>${item.short}</b>${stars(tier.level)}
  <em>${p.refund?backText(p.refund):effectText(p.id,tier.level)}</em></div></button>`
}
function results(prizes:Prize[]){
 const featured=starRelic(prizes)
 const first=prizes[0],item=relics[first.id],single=prizes.length===1
 const count=prizes.filter(p=>!p.before).length,raised=prizes.filter(p=>p.advanced&&p.before).length
 const total=prizes.reduce((a,p)=>a+p.refund,0)
 return `<div class="prize-report" data-tier="${featured.tier}" role="region" aria-label="뽑기 결과">
  <div class="prize-title"><b>${total?'뽑기 결과':'유물 획득'}</b><small>티켓 ${prizes.length}장 사용 · 즉시 적용</small></div>
  ${single?'':featured.html}
  ${single?`<div class="one-prize" data-rarity="${item.grade}" style="${gradeStyle(first.id)}">
    <button data-prize="${first.id}" class="relic-podium" aria-label="${item.name} 자세히 보기">${gradeBadge(first.id)}${exhibit(first.id)}</button>
    <small>${first.refund?'최고 단계 중복':!first.before?'첫 획득':first.advanced?first.level+'단계 달성':'같은 유물 +1'}</small>
    <h3>${item.name}</h3>${stars(first.level)}
    <b>${first.refund?'레드다이아 '+backText(first.refund):effectText(first.id,first.level)}</b>
    <p>${first.refund?'페이백이 보유 잔액에 반영됐어요.':'누적 '+first.copies+'개 · '+stepText(first.copies)}</p>
    ${first.refund?'':'<div class="prize-hint">'+traitText(first.id,first.level)+'</div>'}
   </div>`:`<p class="draw-totals">첫 획득 ${count}개 · 단계 상승 ${raised}회${total?' · 페이백 '+backText(total):''}</p>
   <div class="prize-grid">${prizes.map(resultCard).join('')}</div>`}
  ${single?featured.html:''}
  <div class="prize-actions"><button data-collection>진열장</button><button class="vault-goto" data-dismiss>확인</button></div>
 </div>`
}

export function relicPane(panel:HTMLElement,s:Profile,collection:()=>void,store:()=>void,roll:(n:number)=>Prize[]|undefined){
 const body=panel.querySelector<HTMLElement>('.summon')!
 let busy=false
 const button=(key:string,fn:()=>void)=>{
  const b=body.querySelector<HTMLButtonElement>('[data-'+key+']')
  if(b)b.onclick=()=>{if(b.isConnected&&!b.disabled)fn()}
 }
 function commit(n:number){
  if(busy||!body.isConnected)return
  busy=true
  try{
   const prizes=roll(n)
   if(!prizes){render('저장에 실패했어요. 티켓은 사용되지 않았어요.');return}
   panel.querySelector('.menu-caption')!.textContent='수집 '+totalOwned(s)+' / '+relics.length
   syncWallet(panel,s)
   const premium=prizes.some(p=>!p.refund&&['SSR','L'].includes(relics[p.id].grade))
   cue(premium?'legend':'reward',.54,.45,1,'draw',true)
   body.innerHTML=results(prizes)
   body.scrollTop=0
   connectHighlight(body,'[data-prize]')
   button('collection',collection)
   button('dismiss',()=>render())
   body.querySelectorAll<HTMLButtonElement>('[data-prize]').forEach(b=>b.onclick=()=>inspectRelic(s,Number(b.dataset.prize)))
   body.querySelector<HTMLButtonElement>('[data-dismiss]')!.focus({preventScroll:true})
  }finally{busy=false}
 }
 function confirmBatch(n:number){
  const full=!unfilled(s)
  const d=detailSheet(full?'수집 완료 후 뽑기':'여러 번 뽑기',`<div class="draw-question">${ticketIcon}
   <h3>티켓 ${n}장을 사용할까요?</h3>
   <p>보유 ${s.relicTickets}장 → 사용 후 ${s.relicTickets-n}장</p>
   <p>${full?'모든 유물이 완성되어 레드다이아 '+num(n*refund)+'개만 받아요.':'최고 단계 유물이 다시 나오면 한 개당 레드다이아 '+refund+'개를 받아요.'}</p>
   <div><button data-no>취소</button><button data-yes>${n}회 뽑기</button></div></div>`)
  d.querySelector<HTMLButtonElement>('[data-no]')!.onclick=()=>d.close()
  const yes=d.querySelector<HTMLButtonElement>('[data-yes]')!
  yes.onclick=()=>{
   if(yes.disabled||!d.open)return
   yes.disabled=true;d.close();commit(n)
  }
 }
 function render(message=''){
  const full=!unfilled(s)
  const action=(n:number)=>`<button class="roll-button" data-draw="${n}" aria-label="${n}회 뽑기, 유물 티켓 ${n}장 사용" ${n>s.relicTickets?'disabled':''}>
    <b>${n}회</b><span>${ticketIcon} × ${n}</span></button>`
  body.innerHTML=`<div class="draw-tools">
   <button data-collection>진열장</button><button data-odds>확률 정보</button><button data-log>뽑기 내역</button>
   </div>
   <div class="vault-poster" role="img" aria-label="AI 서버실에 봉인된 유물 금고">
    <div class="pool-head"><small>기억의 진열장　${totalOwned(s)} / ${relics.length}</small><b>한때 우리의 전부였던 것들</b></div>
    <div class="poster-samples">${[11,9,10].map(exhibit).join('')}</div></div>
   <div class="relic-rates" aria-label="등급별 등장 확률">${rates()}</div>
   <div class="draw-bottom">
    <div class="ticket-balance"><span>${ticketIcon} 유물 티켓 <b>${s.relicTickets}장</b></span>
     <button data-shop>티켓 구매 <b>＋</b></button></div>
    <div role="status">${message||(full?'전부 완성 · 1회당 레드다이아 '+refund+'개만 지급':maxTier+'단계 중복 시 레드다이아 '+refund+'개 페이백')}</div>
    <div class="draw-actions">${action(1)+action(batch)}</div>
   </div>`
  button('odds',()=>showRelicOdds(s))
  button('log',()=>drawHistory(s))
  button('collection',collection)
  button('shop',store)
  body.querySelectorAll<HTMLButtonElement>('[data-draw]').forEach(b=>b.onclick=()=>{
   if(!b.isConnected||b.disabled||busy)return
   const n=Number(b.dataset.draw)
   if(n>1||full)confirmBatch(n)
   else commit(n)
  })
 }
 render()
}

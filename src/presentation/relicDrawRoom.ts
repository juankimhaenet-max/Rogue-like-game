import relics from '../data/relics.json'
import type {Profile} from '../meta'
import {drawSize,type Prize} from '../application/relicDraw'
import {effectText,eligible,maxCopies,maxTier,progressOf,totalOwned,unfilled} from '../domain/relics'
import {exhibit,inspectRelic,stars,stepText,detailSheet} from './relicExhibit'
import {ticketIcon} from './relicTickets'
import {menuHeader} from './menuHeader'
import './relicDrawRoom.css'

function showOdds(s:Profile){
 const n=eligible(s).length
 const lines=relics.map(({id,short})=>{
  const capped=s.vault[id].copies===maxCopies
  return `<div class="effect-row" data-chance="${id}">${exhibit(id)}<b>${short}</b>
    <strong>${capped?'최고 단계 · 제외':(100/n).toFixed(2)+'%'}</strong></div>`
 }).join('')
 detailSheet('뽑기 확률',`<p>${n?'남은 '+n+'종이 각각 1/'+n+' 확률로 나와요.':'모든 유물이 최고 단계예요.'}
  같은 유물도 다시 나올 수 있어요. 여러 번 뽑는 중에도 ${maxTier}단계가 된 유물은 즉시 제외돼요.</p>${lines}
  <p>소수점 셋째 자리에서 반올림해 합계가 100%와 조금 다를 수 있어요.</p>`)
}
function drawHistory(s:Profile){
 const list=s.relicLog.map(({at,ids})=>{
  const date=new Date(at).toLocaleString('ko-KR',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})
  return `<div class="draw-record"><div><b>${ids.length}회 뽑기</b><small>${date}</small></div>${[...new Set(ids)].map(id=>
    `<span>${exhibit(id)}${relics[id].short} ×${ids.filter(x=>x===id).length}</span>`).join('')}</div>`
 }).join('')
 detailSheet('뽑기 내역',list?'<p>최근 20건까지 보관해요.</p>'+list:'<div class="archive-empty">아직 뽑기 내역이 없어요.</div>')
}
function resultCard(p:Prize){
 const item=relics[p.id],tier=progressOf(p.copies)
 const tag=!p.before?'첫 획득':tier.maxed?'최고 단계':p.advanced?tier.level+'단계 달성':'중복 '+tier.filled+'/'+tier.need
 return `<button data-prize="${p.id}" data-grade="${p.advanced?'up':'copy'}" style="--tint:${item.color}">
  ${exhibit(p.id)}<div><small>${tag}</small><b>${item.short}</b>${stars(tier.level)}
  <em>${effectText(p.id,tier.level)}</em></div></button>`
}
function results(prizes:Prize[]){
 const first=prizes[0],item=relics[first.id]
 const single=prizes.length===1
 const count=prizes.filter(p=>!p.before).length,raised=prizes.filter(p=>p.advanced&&p.before).length
 return `<div class="prize-report" role="region" aria-label="뽑기 결과">
  <div class="prize-title"><b>유물 획득</b><small>티켓 ${prizes.length}장 사용 · 즉시 적용</small></div>
  ${single?`<div class="one-prize" style="--tint:${item.color}">
    <div class="relic-podium">${exhibit(first.id)}</div>
    <small>${!first.before?'첫 획득':first.advanced?first.level+'단계 달성':'같은 유물 +1'}</small>
    <h3>${item.name}</h3>${stars(first.level)}
    <b>${effectText(first.id,first.level)}</b>
    <p>누적 ${first.copies}개 · ${stepText(first.copies)}</p>
   </div>`:`<p>첫 획득 ${count}개 · 단계 상승 ${raised}회</p>
   <div class="prize-grid">${prizes.map(resultCard).join('')}</div>`}
  <div class="prize-actions"><button data-collection>진열장</button><button class="vault-goto" data-dismiss>확인</button></div>
 </div>`
}

export function drawRoom(panel:HTMLElement,s:Profile,collection:()=>void,store:()=>void,roll:(n:number)=>Prize[]|undefined){
 panel.hidden=false
 panel.className='draw-room archive-room rush-panel'
 // Keep outcomes immediate. Only the content below the header changes after a draw.
 panel.innerHTML='<article>'+menuHeader('vault','유물 뽑기','수집 '+totalOwned(s)+' / '+relics.length,s)+'<div class="summon"></div></article>'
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
   body.innerHTML=results(prizes)
   button('collection',collection)
   button('dismiss',()=>render())
   body.querySelectorAll<HTMLButtonElement>('[data-prize]').forEach(b=>b.onclick=()=>inspectRelic(s,Number(b.dataset.prize)))
   body.querySelector<HTMLButtonElement>('[data-dismiss]')!.focus({preventScroll:true})
  }finally{busy=false}
 }
 function confirmBatch(n:number){
  const d=detailSheet('여러 번 뽑기',`<div class="draw-question">${ticketIcon}
   <h3>티켓 ${n}장을 사용할까요?</h3>
   <p>보유 ${s.relicTickets}장 → 사용 후 ${s.relicTickets-n}장</p>
   <div><button data-no>취소</button><button data-yes>${n}회 뽑기</button></div></div>`)
  d.querySelector<HTMLButtonElement>('[data-no]')!.onclick=()=>d.close()
  const yes=d.querySelector<HTMLButtonElement>('[data-yes]')!
  yes.onclick=()=>{
   if(yes.disabled||!d.open)return
   yes.disabled=true;d.close();commit(n)
  }
 }
 function render(message=''){
  const many=drawSize(s),remaining=unfilled(s)
  const action=(n:number)=>`<button class="roll-button" data-draw="${n}" aria-label="${n}회 뽑기, 유물 티켓 ${n}장 사용" ${n>s.relicTickets?'disabled':''}>
    <b>${n}회 뽑기</b><span>${ticketIcon} × ${n}</span></button>`
  body.innerHTML=`<div class="draw-tools">
   <button data-collection>진열장</button><button data-odds>확률 정보</button><button data-log>뽑기 내역</button>
   </div>
   <div class="vault-poster" role="img" aria-label="AI 서버실에 봉인된 유물 금고"></div>
   <div class="draw-bottom">
    <div class="ticket-balance"><span>${ticketIcon} 유물 티켓 <b>${s.relicTickets}장</b></span>
     <button data-shop>티켓 구매 <b>＋</b></button></div>
    <div role="status">${message||(!remaining?'모든 유물이 최고 단계예요.':s.relicTickets?'중복 유물은 자동 누적 · '+maxTier+'단계 달성 시 제외':'상점에서 유물 티켓을 구매하세요.')}</div>
    <div class="draw-actions">${remaining?action(1)+(many>1?action(many):''):'<button class="vault-goto" data-all-complete>완성된 진열장 보기</button>'}</div>
   </div>`
  button('odds',()=>showOdds(s))
  button('log',()=>drawHistory(s))
  button('collection',collection)
  button('all-complete',collection)
  button('shop',store)
  body.querySelectorAll<HTMLButtonElement>('[data-draw]').forEach(b=>b.onclick=()=>{
   if(!b.isConnected||b.disabled||busy)return
   const n=Number(b.dataset.draw)
   if(n>1)confirmBatch(n)
   else commit(n)
  })
 }
 render()
}

import {heroes,type Profile} from '../meta'
import {allStages,bossInterval} from '../domain/campaign'
import {highestClear} from '../domain/identity'
import {boards,boardSize,callsign,sameScore,scorecard,type Board,type Standing,type Standings,type Scorecard} from '../domain/ranking'
import type {AccountSave} from '../cloud'
import {menuHeader} from './menuHeader'
import {portrait} from '../render'
import {openDetail} from './dock'
import {equipmentDialog} from './gearStudio'
import {play} from './motion'
import {vacancies} from './rankSlots'
import {showLeague,type LeagueOptions} from './league'
import './ranking.css'

const titles={stage:'진행도',power:'전투력',wins:'전투 승리'}
const labels={stage:'최고 스테이지',power:'최고 기본 전투력',wins:'전투 승리'}
const hint={
 stage:'로비에서 가장 멀리 돌파한 구역이에요. 환생하거나 이전 구역으로 돌아가도 기록은 남아요.',
 power:'장비와 성장을 반영한 기본 전투력 중 가장 높은 기록이에요. 일시적인 전투 효과는 제외해요.',
 wins:'직접 전투에서 최종 보스를 쓰러뜨린 누적 횟수예요. 로비 자동전투와 주간 서버는 제외해요.'
}
const target={stage:'로비에서 첫 구역을 돌파해 보세요.',power:'첫 구역을 돌파하거나 전투를 마치세요.',wins:'전투에서 최종 보스를 처치해 보세요.'}
const crown=`<svg viewBox="0 0 48 40" aria-hidden="true" stroke="#311638" stroke-linejoin="round" stroke-width="3">
 <path d="M5 12L16 20L24 5L32 20L43 12L39 32H9Z" fill="#ffbc23"/>
 <path d="M9 30H39V36H9Z" fill="#ffe573"/><path d="M24 17L28 23L24 28L20 23Z" fill="#fe4780" stroke-width="1.6"/>
 <g fill="#fff297"><circle cx="5" cy="11" r="3.3"/><circle cx="24" cy="5" r="3.4"/><circle cx="43" cy="11" r="3.3"/></g></svg>`
const refresh=`<svg viewBox="0 0 28 28" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M23 10A10 10 0 1 0 23 18M23 4V11H16"/></svg>`
const number=(n:number)=>n.toLocaleString('ko-KR')
const value=(key:Board,n:number)=>key==='stage'?highestClear(n):key==='wins'?number(n)+'승':number(n)
const compact=new Intl.NumberFormat('ko-KR',{notation:'compact',maximumFractionDigits:1})
const short=(key:Board,n:number,limit=100_000_000)=>n>=limit?compact.format(n)+(key==='wins'?'승':''):value(key,n)
const face=(pilot:number)=>'<img alt="'+heroes[pilot].name+'" src="'+portrait(pilot)+'">'
function summary(card:Scorecard,key:Board){
 return '<div class="score-facts">'+boards.map(k=>`<div class="${k===key?'accent':''}"><span>${labels[k]}</span><b>${value(k,card[k])}</b></div>`).join('')+'</div>'
}
function record(row:Standing,key:Board,self:boolean){
 const sheet=equipmentDialog('랭킹 기록')
 sheet.classList.add('rank-detail')
 sheet.insertAdjacentHTML('beforeend',`<div class="racer">
  ${face(row.pilot)}<div><small>${titles[key]} ${row.place}위 ${self?' · 나':''}</small>
   <h3>${callsign(row.id)}</h3><span>출전 대원 · ${heroes[row.pilot].name}</span></div>
  </div>${summary(row,key)}<p>${hint[key]}</p>`)
 openDetail(sheet)
}

function chase(key:Board,table:Standings){
 const {self,rows}=table
 if(!self)return target[key]
 if(self.place===1){
  if(rows.length===1)return '첫 기록을 세웠어요. 다음 도전자를 기다리고 있어요.'
  if(rows[1][key]===self[key])return '공동 선두예요. 한 걸음 더 나아가 보세요!'
  return '2위와의 차이 · '+delta(key,self[key]-rows[1][key])
 }
 const next=rows.slice().reverse().find(row=>row[key]>self[key])
 if(!next)return '새로고침하면 최신 기록을 볼 수 있어요.'
 return next.place+'위까지 '+delta(key,next[key]-self[key])
}
function delta(key:Board,n:number){
 return number(n)+(key==='stage'?'구역':key==='power'?' 전투력':'승')
}

function milestone(key:Board,score:number){
 const step=key==='stage'?bossInterval:key==='wins'?5:10**Math.max(2,Math.floor(Math.log10(score))-1)
 const next=step*(1+Math.floor(score/step))
 if(key==='stage'&&next>allStages)return ''
 const fill=Math.max(0,Math.min(100,100*(score%step)/step))
 return `<div class="rank-marker"><div><b>${key==='stage'?'다음 보스':'다음 목표'}</b>
  <strong>${value(key,next)}</strong></div><i aria-hidden="true" style="--fill:${fill}%"></i>
  <small>목표까지 ${delta(key,next-score)}</small></div>`
}

type RankAccount=Pick<AccountSave,'watchRankings'|'rankDeferred'|'waiting'|'conflict'>
export function ranking(panel:HTMLElement,s:Profile,source:RankAccount|null|undefined,testing:boolean,login:()=>void,options:Omit<LeagueOptions,'testing'|'login'>){
 const watch=source?.watchRankings
 panel.className='rank-room rush-panel'
 panel.innerHTML=`<article>${menuHeader('podium','랭킹','전체 서버 · TOP '+boardSize,s)}
  <nav aria-label="랭킹 종목">${boards.map(k=>'<button data-board="'+k+'">'+titles[k]+'</button>').join('')}<button data-league>검증전</button></nav>
  <div class="rank-toolbar"><b></b><span role="status"></span>
   <button type="button" class="rank-skip" hidden>끝으로</button><button aria-label="랭킹 새로고침">${refresh}</button>
  </div>
  <div class="rank-content"></div><div class="rank-personal"></div>
 </article>`
 const find=(q:string)=>panel.querySelector<HTMLElement>(q)!
 const content=find('.rank-content'),foot=find('.rank-personal'),bar=find('.rank-toolbar')
 const stamp=bar.querySelector('span')!,reload=bar.querySelector<HTMLButtonElement>('[aria-label="랭킹 새로고침"]')!
 const jump=find('.rank-skip') as HTMLButtonElement
 const nearEnd=()=>content.scrollTop>(content.scrollHeight-content.clientHeight)*.5
 const refreshJump=()=>{
  const top=nearEnd()
  jump.textContent=top?'↑ 처음':'↓ 끝'
  jump.setAttribute('aria-label',top?'첫 순위로 이동':'마지막 순위로 이동')
 }
 jump.onclick=()=>{
  const last=content.querySelector('.rank-list > :last-child,.league-rows > :last-child')
  if(nearEnd())content.scrollTop=0
  else if(last){
   const rect=content.getBoundingClientRect()
   content.scrollTop+=(last.getBoundingClientRect().bottom-rect.bottom)*content.offsetHeight/rect.height+8
  }
  refreshJump()
 }
 content.onscroll=refreshJump
 const tabs=[...panel.querySelectorAll<HTMLButtonElement>('[data-board]')]
 const cache=new Map<Board,Standings>()
 let stop:(()=>void)|undefined,live=false,observed=scorecard(s),restoreWatch=false
 let current:Board|'league'='stage'
 const challenge=find('[data-league]')
 function info(key:Board){
  return `<div class="rank-info"><b>${labels[key]} 기준</b>${hint[key]}
   <small>공동 순위는 다음 순위에서 건너뛰어요. 누적 기록은 참고용이며 경쟁 보상에서 제외돼요.</small></div>`
 }
 function offline(key:Board){
  const mine=scorecard(s)??{stage:0,power:s.run.peak,wins:0,runs:0,pilot:s.run.pilot}
  const title=testing?'테스트 모드': '게스트'
  bar.querySelector('b')!.textContent='내 기기 기록'
  stamp.textContent=testing?'테스트 모드':'게스트 · TOP 100 비공개'
  reload.hidden=true
  content.innerHTML=`<div class="rank-poster" data-guest>
   <div><span>${title}</span><h3>${heroes[mine.pilot].name}</h3><small>${labels[key]}</small>
   <strong>${short(key,mine[key])}</strong></div>${face(mine.pilot)}</div>
   ${summary(mine,key)}${info(key)}`
  foot.innerHTML=testing?'<p>테스트 기록은 실제 랭킹에 반영되지 않아요.</p>':
   location.protocol==='file:'?'<p>웹 버전에서 Google로 로그인하면 랭킹에 참여할 수 있어요.</p>':
   '<p>Google 로그인 후 TOP 100을 볼 수 있어요. 순위에는 게임용 별칭과 기록만 표시돼요.</p><button class="primary">Google로 로그인</button>'
  const button=foot.querySelector('button')
  if(button)button.onclick=login
 }
 function render(key:Board,table:Standings,animate=true){
  const scroll=content.scrollTop
  const {rows,self}=table
  const me=(row:Standing)=>self?.id===row.id
  const name=(row:Standing)=>{
   const [alias,tag]=callsign(row.id).split(' #')
   return `<b>${alias}</b><small>#${tag}</small>`
  }
  const head=`<div class="rank-columns"><b>순위</b><b>대원</b><b>${labels[key]}</b></div>`
  const list=rows.map((row,i)=>
   `<button data-slot-number="${i+1}" data-result="${i}" data-place="${row.place}" class="${me(row)?'is-me':''}">
     <em>${row.place===1?crown:''}${row.place}</em>${face(row.pilot)}
     <div>${name(row)}</div><strong>${short(key,row[key])}</strong>
    </button>`).join('')
  const empty=rows.length?'':'<div class="rank-first">'+crown+target[key]+'</div>'
  content.innerHTML=empty+head+`<div class="rank-list" role="group" aria-label="${titles[key]} TOP ${boardSize}">${list}${vacancies(rows.length)}</div>`+
   (self&&rows.length<=3?milestone(key,self[key]):'')+info(key)
  content.querySelectorAll<HTMLButtonElement>('[data-result]').forEach(btn=>{
   const row=rows[Number(btn.dataset.result)]
   btn.setAttribute('aria-label',row.place+'위 '+callsign(row.id)+' '+value(key,row[key])+' 기록 보기')
   if(me(row))btn.classList.add('is-me')
   btn.onclick=()=>record(row,key,me(row))
  })
  foot.innerHTML=self?`<button class="rank-mine"><em>${self.place}위</em>
    <div>${name(self)}</div><strong>${short(key,self[key])}</strong></button>`:'<b>아직 등록된 내 기록이 없어요</b>'
  const button=foot.querySelector('button')
  if(button&&self){
   button.setAttribute('aria-label','내 순위 '+self.place+'위 '+value(key,self[key])+' 기록 보기')
   button.onclick=()=>record(self,key,true)
  }
  const n=scorecard(s)?.[key]??0
  const message=document.createElement('p')
  message.textContent=n>(self?.[key]??0)?'최근 기록은 동기화 후 반영돼요.':chase(key,table)
  foot.append(message)
  stamp.textContent=source?.rankDeferred?'순위 반영 대기':live?'실시간':new Date(table.checked).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit',hour12:false})+' 조회'
  bar.querySelector('b')!.textContent='TOP '+boardSize+(rows.length<boardSize?' · '+number(rows.length)+'명':'')
  content.scrollTop=scroll
  jump.hidden=false;refreshJump()
  if(animate)play(content.querySelector('.rank-list')??content.firstElementChild,[{opacity:.45,translate:'0 6px'},{opacity:1,translate:'0 0'}],210)
 }
 function disconnect(){stop?.();stop=undefined;live=false}
 function select(key:Board,fresh=false){
  disconnect()
  current=key
  restoreWatch=false
  observed=scorecard(s)
  challenge.setAttribute('aria-pressed','false')
  jump.hidden=true;reload.hidden=!watch
  reload.onclick=()=>void select(key,true)
  tabs.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.board===key)))
  if(!fresh)content.scrollTop=0
  if(!fresh)reload.disabled=false
  if(!watch){offline(key);return}
  const old=cache.get(key)
  bar.querySelector('b')!.textContent=labels[key]
  stamp.textContent='기록 확인 중'
  reload.disabled=true
  if(!fresh||!old){
   content.innerHTML='<div class="rank-loading">기록을 불러오고 있어요</div>'
   foot.replaceChildren()
  }
  const active=()=>current===key&&content.isConnected&&!document.hidden
  const failed=()=>{
   if(!active())return
   restoreWatch=!!source?.waiting
   live=false;reload.disabled=false
   const prior=cache.get(key)
   if(prior)render(key,prior,false)
   else{
    content.innerHTML='<div class="rank-empty"><h3>순위표를 불러오지 못했어요</h3><span>연결을 확인하고 다시 시도해 주세요.</span><button>다시 시도</button></div>'+info(key)
    content.querySelector('button')!.onclick=()=>void select(key,true)
   }
   stamp.textContent=source?.conflict?'저장 충돌':prior?'이전 기록 표시 중':'연결 대기'
  }
  if(!navigator.onLine){failed();return}
  let animate=!fresh
  stop=watch(key,(table,streaming)=>{
   if(!active())return
   live=streaming
   cache.set(key,table)
   render(key,table,animate)
   animate=false;reload.disabled=false
  },failed)
 }
 tabs.forEach((btn,i)=>btn.onclick=()=>{if(boards[i]!==current)void select(boards[i])})
 const viewLeague=()=>{
  disconnect()
  current='league'
  content.scrollTop=0;jump.hidden=true
  challenge.setAttribute('aria-pressed','true')
  tabs.forEach(btn=>btn.setAttribute('aria-pressed','false'))
  showLeague(content,foot,bar,{...options,testing,login},refreshJump)
 }
 challenge.onclick=()=>{if(current!=='league')viewLeague()}
 // Keep only the visible, signed-in board subscribed. A new session always
 // starts with a server read, even if a different tab had cached this board.
 if(watch){
  const lifetime=new AbortController(),options={signal:lifetime.signal}
  const resume=()=>{
   if(current==='league'||!content.isConnected)return
   if(document.hidden)disconnect()
   else select(current,true)
  }
  document.addEventListener('visibilitychange',resume,options)
  window.addEventListener('online',resume,options)
  window.addEventListener('offline',resume,options)
  window.addEventListener('pagehide',disconnect,options)
  window.addEventListener('pageshow',e=>{if(e.persisted)resume()},options)
  const observer=new MutationObserver(()=>{
   if(content.isConnected&&!panel.hidden)return
   disconnect();observer.disconnect();lifetime.abort()
  })
  observer.observe(panel,{childList:true,attributes:true,attributeFilter:['hidden']})
 }
 if(options.focus)viewLeague()
 else void select(current)
 return ()=>{
  if(current==='league'||!content.isConnected||document.hidden)return
  if(source){
   if(restoreWatch&&!source.waiting&&!source.conflict&&navigator.onLine)select(current,true)
   else if(live&&source.rankDeferred&&stamp.textContent!=='순위 반영 대기')stamp.textContent='순위 반영 대기'
   return
  }
  const next=scorecard(s)
  if(sameScore(observed,next))return
  observed=next
  offline(current)
 }
}

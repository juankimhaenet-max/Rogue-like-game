import {vacancies} from './rankSlots'
import {callsign} from '../domain/ranking'
import {layout,weekCaption} from '../domain/weekly'
import type {LeagueClient,Ticket,Verified} from '../infrastructure/league'
import {portrait} from '../render'

type Challenge={client?:LeagueClient;start:(ticket:Ticket)=>void;focus?:boolean}
export type LeagueOptions=Challenge&{testing:boolean;login:()=>void}
export function notice(error:unknown){
 const hints:Record<string,string>={
  conflict:'계정에서 이어할 진행도를 먼저 선택해 주세요.',
  login:'Google 로그인과 진행도 동기화를 확인해 주세요.',
  setup:'검증전 서버를 준비 중이에요.',
  early:'기록을 확인하고 있어요. 잠시 후 다시 보내 주세요.',
  expired:'제출 기한 24시간이 지났어요. 새로 도전해 주세요.',
  rollover:'주간 코스 교체 시간이에요. 새로고침 후 다시 도전하세요.',
  incomplete:'서버에서 완주를 확인하지 못했어요. 새로 도전해 주세요.',
  ticket:'이 도전권은 사용할 수 없어요. 새로 도전해 주세요.'
 }
 return (error instanceof Error&&hints[error.message])||'서버에 연결할 수 없어요. 잠시 후 다시 시도하세요.'
}
const score=(n:number)=>n.toLocaleString('ko-KR')+'점'
export const verified=(result:Verified)=>(result.updated?'최고 기록 갱신! ':'검증 완료 · ')+score(result.points)+' · 주간 최고 '+score(result.best)
const intro=`<div class="league-intro"><img alt="키온" src="${portrait(0)}"><div><small>전원 동일 장비 · 키온 Lv.20</small>
 <h3>90초 검증전</h3><b>전원 3개 차단 · 예측탄 6회 회피</b></div></div>
 <div class="rank-info">빨리 차단하고 체력을 지켜 보세요. 완주하면 서버가 이동 기록을 재생해 점수를 계산해요.
 <small>매주 최고 점수만 자동 별칭으로 공개돼요. 일반 전투 기록과 보상에는 영향이 없어요.</small></div>`
export function showLeague(host:HTMLElement,foot:HTMLElement,bar:HTMLElement,options:LeagueOptions,updated:()=>void){
 const {client,start,testing,login}=options
 host.innerHTML='<div class="league-view">'+intro+'<div class="league-rows"></div></div>'
 const area=host.querySelector<HTMLElement>('.league-rows')!
 const stamp=bar.querySelector('span')!,title=bar.querySelector('b')!
 const jump=bar.querySelector<HTMLButtonElement>('.rank-skip')!
 const reload=bar.querySelector<HTMLButtonElement>('[aria-label="랭킹 새로고침"]')!
 const connected=()=>area.isConnected
 const button=document.createElement('button'),status=document.createElement('p')
 status.role='status'
 button.className='primary'
 foot.replaceChildren(status,button)
 title.textContent='서버 검증 TOP 100'
 stamp.textContent=testing?'테스트 모드':client?'조회 중':'게스트'
 reload.hidden=!client;reload.disabled=false
 if(!client){
  status.textContent=testing?'일반 모드에서 참여할 수 있어요.':'Google 계정을 연결하면 참여할 수 있어요.'
  if(testing||location.protocol==='file:')button.remove()
  else{button.textContent='Google로 로그인';button.onclick=login}
  return
 }
 const label=()=>button.textContent=client.pending()?'완주 기록 다시 보내기':'90초 도전 시작'
 label()
 async function load(msg=''){
  if(!client||!connected())return
  reload.disabled=true
  try{
   const {week,rows,self}=await client.board()
   if(!connected())return
   stamp.textContent=layout(week).formation.name+' · '+rows.length+'명'
   status.textContent=msg||(self?('나 · '+(self.place?self.place+'위':'100위 밖')+' · '+score(self.points)):'아직 이번 주 완주 기록이 없어요.')
   const when=document.createElement('small')
   when.textContent=weekCaption(week)
   area.replaceChildren(when)
   if(!rows.length)area.insertAdjacentHTML('beforeend','<p>이번 주 첫 기록에 도전하세요!</p>')
   for(const row of rows){
    const line=document.createElement('div')
    if(row.id===self?.id)line.className='is-me'
    const rank=document.createElement('em'),name=document.createElement('span'),n=document.createElement('strong')
    rank.textContent=row.place+'위'
    name.textContent=callsign(row.id)
    n.textContent=score(row.points)
    line.append(rank,name,n);area.append(line)
   }
   area.insertAdjacentHTML('beforeend',vacancies(rows.length,true))
   jump.hidden=false;updated()
  }catch(error){
   if(!connected())return
   stamp.textContent=area.childElementCount?'이전 기록':'연결 대기'
   status.textContent=msg||notice(error)
  }finally{if(connected())reload.disabled=false}
 }
 reload.onclick=()=>void load()
 button.onclick=async()=>{
  button.disabled=true;reload.disabled=true
  try{
   const next=client.pending()
   if(next){
    status.textContent='서버에서 확인 중'
    const result=await client.submit(next)
    if(connected())await load(verified(result))
   }else{
    status.textContent='코스 준비 중'
    const ticket=await client.start()
    if(connected())start(ticket)
   }
  }catch(e){if(connected())status.textContent=notice(e)}
  finally{if(connected()){button.disabled=false;reload.disabled=false;label()}}
 }
 void load()
}

import {guideMission} from './firstCut'
import {huntProgress} from '../domain/hunt'
import {breakChapters} from '../domain/bossDuel'
import {canCounter,prediction} from '../domain/sortieBoss'
import {duel as duelRules,pressure} from '../data/sortieBoss.json'
import {guardianMoves,movesAt,rageInterval} from '../domain/bossSkills'
import type {Game} from '../game'
import {sector,endStage,difficulties,type Run} from '../domain/campaign'
import {traceRules} from '../domain/serverTrace'
import {targetFor,targetName,storedCuts,reducedHp,perCut,cutLimit} from '../domain/outage'
import {bossMaxHp} from '../domain/encounter'
import {supportBrief} from './journey'
import {grid} from '../domain/powerGrid'
import {routing} from '../domain/powerRoute'
import {stationArt} from './gridArt'
import {guardian} from './guardians'
import './power.css'

const plug='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M8 3V9M16 3V9M4 9H20M6 9V12A6 6 0 0 0 18 12V9M12 18V22"/></svg>'
const format=(n:number)=>n.toLocaleString('ko-KR')
const ticks=(count:number)=>'<span class="cut-ticks">'+grid.times.map((_,i)=>'<i'+(i<count?' class="lit"':'')+'></i>').join('')+'</span>'
export function cutMeter(g:Game){
 const r=g.relay
 const state=r?g.t<r.start?'preview':'active':g.relayCount?'saved':'waiting'
 const meter=g.power.count?'<span class="route-count">'+(g.power.armed?'셧다운':'회로 '+g.power.count)+'</span>':ticks(g.relayCount)
 return '<div class="hud-power" data-state="'+state+'">'+plug+'전원 '+g.relayCount+'/'+cutLimit+meter+'</div>'
}
const powerIcon='<svg aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke-linecap="round"><circle cx="24" cy="24" r="22" fill="#171537" stroke="#fec656" stroke-width="2"/><path d="M16 13A14 14 0 1 0 32 13 M24 9V23" stroke="#ffdd55" stroke-width="5"/></svg>'
const routeIcon='<svg aria-hidden="true" viewBox="0 0 52 48"><g stroke="#1a1138" stroke-width="2.6" stroke-linejoin="round"><path fill="#ff8554" d="M4 34L4 5L11 6L36 30L27 39Z"/><path fill="white" d="M6 8L31 33L12 24Z" stroke="none"/><path fill="#ffd361" d="M17 35L34 18L39 23L33 29L43 39L37 45L27 35L22 40Z"/><path fill="#43c3ff" d="M36 5L51 11L49 26L36 37L23 26L21 11Z"/><path fill="#d2ffff" d="M36 9V32L26 24L25 14Z" stroke="none"/></g></svg>'
function routeMission(g:Game){
 const power=g.power,r=power.route,duel=g.duel
 const panel=(title:string,tag:string,tip:string,state:string,progress=1)=>
  '<div class="grid-guide route-guide '+state+'">'+(state==='terminate'?powerIcon:state.startsWith('node')||state==='broken'?stationArt(g.mission.chapter):routeIcon)+
  '<div><strong>'+title+'</strong><b>'+tag+'</b><span>'+tip+'</span></div><i style="width:'+Math.round(progress*100)+'%"></i></div>'
 if(power.finish)return panel('서버 셧다운','지금!','금색 전원 스위치를 밟으면 승리!','terminate')
 if(duel){
  const task=duel.task
  if(task){
   const left=Math.max(0,task.leftAt-g.t)
   const progress=task.holdTime&&task.hold?Math.round(task.hold/task.holdTime*100)+'%':task.path.length>1?(task.step+1)+'/'+task.path.length:''
   return panel((duel.lastBreak?'마지막 약점':task.rule.name)+(progress?'　'+progress:''), (Math.ceil(left*10)/10).toFixed(1)+'초',task.hint,'node'+(left<=1.5?' urgent':''),left/task.rule.seconds)
  }
  if(duel.bonus(g.t)){
   const left=duel.exposedUntil-g.t
   return panel('약점 노출　+'+g.counterBonus+'%',(Math.ceil(left*10)/10).toFixed(1)+'초',
    '보스 HP −'+duel.fracture+'% · 내 체력 +'+duel.recovery+'%', 'broken',left/(duelRules.expose+(g.relayCount>=2?duelRules.extra:0)))
  }
 }
 if(r){
  const left=Math.ceil(r.until-g.t)
  const tip=r.returning?r.hint:'<mark>칼날 · 보스 +'+routing.attack+'%</mark>　<mark>방패 · 보호막 '+routing.shield+'%</mark>'
  return panel(r.returning?'방화벽 접촉':r.name+(r.slot===2?' · 틈으로!':' · 밟기'),left+'초',tip,r.returning||left<=2?'urgent':'choice',(r.until-g.t)/routing.seconds)
 }
 if(power.noticeUntil>g.t){
  if(!power.last)return panel('회로 시간 종료','차단 성공','약화와 회복 보상은 유지돼요','missed')
  if(power.armed)return panel('셧다운 준비','회로 3/3','최종 보스 HP '+routing.finish+'%에 스위치 개방','terminate')
  return panel(power.last==='attack'?'칼날 충전!':'방패 충전!','회로 '+power.count+'/3',power.label,power.last)
 }
 return ''
}
export function cutMission(g:Game){
 const r=g.relay
 if(!r&&g.t<g.cutUntil){
  if(g.weekly)return '<div class="grid-guide cut-success">'+stationArt(g.mission.chapter)+'<div><strong>전원 차단! '+g.relayCount+'/3</strong><b>회복 20%</b><span>차단 +1,500점 · 누적 속도 보너스 +'+g.weekly.quick+'</span></div></div>'
  const text=g.powerTarget?'로비 보스 '+targetName(g.powerTarget)+' · 최대 HP −'+g.bestCuts*perCut+'%'+(g.previousCuts>=g.relayCount?' 유지':''):'파밍 보상 획득'
  return '<div class="grid-guide cut-success">'+stationArt(g.mission.chapter)+'<div><strong>전원 차단! '+g.relayCount+'/'+cutLimit+'</strong><b>회복 20% · +35 G</b><span>'+text+'</span></div></div>'
 }
 if(!r){
  if(g.weekly){
   const trace=g.trace,relay=Number.isFinite(g.nextRelay),alert=trace.mark&&!trace.mark.resolved
   const event=Math.min(g.nextRelay,trace.next)
   const hint=alert?'지금 방향을 바꿔요!':g.boss?g.objective:!Number.isFinite(event)?'마지막까지 생존하세요':(relay&&event===g.nextRelay?'전원 가동':'예측탄')+' '+Math.max(0,Math.ceil(event-g.t))+'초 전'
   return (g.weekly.ranked?'': '주간 서버 · ')+g.weekly.label+'<div>'+hint+'</div>'
  }
  const route=(g.duel?'':g.t>=3?guideMission(g):'')||routeMission(g)
  if(route)return route
  const boss=g.boss,opening=g.finalRules?.opening
  if(boss?.guardian?.cast?.skill.id==='feedback')return '약점 공략 실패<div>화살표를 따라 붉은 띠 밖으로!</div>'
  if(g.duel&&boss&&!boss.guardian?.cast){
   const duel=g.duel
   if(g.t<duel.missedUntil)return '연결 시간 초과<div>'+(duel.lastBreak?'남은 체력을 직접 깎으세요!':'다음 표식에서 재도전')+'</div>'
   if(duel.next-g.t<=4&&duel.ready(g.t,boss.hp/boss.max))return '약점 공략 준비'+(g.finalRules?.counter?' · 실패 시 역류':'')+'<div>'+breakChapters[duel.chapter].hint+'</div>'
   if(duel.heat(g.t)&&g.t>=g.openingUntil)return '서버 과열 · 피해 +'+duel.heat(g.t)+'%<div>'+g.objective+'</div>'
   if(g.t-duel.started<12)return '보스전 3분 · '+movesAt(duel.chapter,duel.difficulty).length+'개 패턴<div>청록색 표식으로 약점 공략</div>'
  }
  if(boss?.id===10&&opening&&g.relayCount>=opening.cuts&&g.duel&&g.t>=g.duel.started+opening.after-10){
   const left=Math.ceil(g.duel.started+opening.after-g.t)
   const hint=g.t<g.openingUntil?'반격 +'+g.counterBonus+'% · '+Math.ceil(g.openingUntil-g.t)+'초':
    left>0?'반격 해금 '+left+'초 전':'패턴 회피 시 반격 +'+opening.bonus+'%'
   return hint+'<div>'+g.objective+'</div>'
  }
  if(!boss&&g.t-g.lastLevelAt>=16&&!g.duel&&g.manual&&!g.practice){
   const wait=Math.max(0,Math.ceil(g.nextPassive-g.t))
   const next=g.nextRelay<=g.nextPassive&&g.nextRelay<Infinity?'전원 가동 '+Math.ceil(g.nextRelay-g.t)+'초 전':
    g.sparePassive?(wait?'패시브 드롭 '+wait+'초 후부터':'다음 처치 · 패시브 드롭'):'다음 Lv.까지 XP '+Math.max(0,g.need-g.xp)
   return next+'<div>'+huntProgress(g.kills)+'</div>'
  }
  const danger=boss?.guardian?.danger
  return (danger?'보스 피해 +'+danger+'% · 패턴 회피 시 해제':g.location)+'<div>'+(g.hunting&&!boss&&!g.duel?huntProgress(g.kills):g.objective)+'</div>'
 }
 const preview=g.t<r.start
 // In the mirror puzzle only the cable identifies the real switch.
 const mirror=r.spec.kind==='mirror'
 const target=mirror?r.center:r
 const dx=target.x-g.x,dy=target.y-g.y,distance=Math.hypot(dx,dy)
 const close=distance<=(mirror?195:r.spec.radius)
 const angle=Math.atan2(dy,dx)+(r.escape?Math.PI:0)
 const bearing=close&&!r.escape?'':'<em aria-hidden="true" class="relay-bearing" style="transform:rotate('+angle.toFixed(2)+'rad)"></em>'
 const holding=close&&!mirror&&!r.escape&&r.charging
 const hint=preview&&!mirror&&close?'도착! 시작할 때까지 기다리세요':
  !preview&&holding?'원 안에서 유지 · '+Math.max(.1,r.spec.hold-r.held).toFixed(1)+'초 남음':r.hint
 const left=Math.max(1,Math.ceil((preview?r.start:r.until)-g.t-1e-8))
 const count=r.goal>1?' · '+r.step+'/'+r.goal:''
 const time=preview?'시작 '+left+'초 전':left+'초'
 const progress=preview?1-left/g.relaySchedule.preview:(r.step+r.fraction)/r.goal
 return '<div class="grid-guide" style="--accent:'+r.spec.color+'"><figure class="station-icon">'+stationArt(r.chapter)+bearing+'</figure>'+
  '<div><strong>'+r.spec.name+count+'</strong><b class="'+(!preview&&left<=5?'urgent':'')+'">'+time+'</b><span>'+hint+'</span></div>'+
  '<i style="width:'+Math.min(100,progress*100)+'%"></i></div>'
}
export function launchMessage(g:Game){
 if(g.weekly)return '90초 생존 · 전원 차단과 예측탄 회피'
 return g.powerTarget?'전원 차단 목표 · 로비 보스 '+targetName(g.powerTarget)+' '+g.mission.story[1]:g.mission.story[0]+' · 파밍 전투'
}
function objectiveCard(r:Run,attempt?:number){
 const aim=targetFor(r)
 if(!aim)return '<div class="cut-card replay"><div><strong>파밍 전투'+(attempt===undefined?'':' · 전원 '+attempt+'/3')+'</strong><span>'+
  (r.cleared===endStage?(difficulties[r.difficulty+1]?'지도에서 다음 난이도로 이동하세요.':'모든 난이도를 돌파했습니다.'):'최고 구역에서 전투하면 로비 보스를 약화할 수 있어요.')+
  (r.outage?' '+difficulties[r.outage.difficulty].name+' '+targetName(r.outage)+' 약화 보관 중':'')+'</span></div></div>'
 const stage=sector({...r,cleared:aim.boss-1})
 const count=storedCuts(r,aim),base=bossMaxHp(stage)
 const hp=count?'최대 HP '+format(base)+' → '+format(reducedHp(base,count))+'  (−'+count*perCut+'%)':'1개당 HP −'+perCut+'% · 최대 −'+perCut*cutLimit+'%'
 return '<div class="cut-card" data-cuts="'+count+'">'+guardian(stage.chapter)+'<div>'+
  '<strong>로비 보스 '+targetName(aim)+' · '+stage.story[1]+'</strong><span>'+hp+'</span>'+
  '<small>'+ticks(count)+(attempt===undefined?'':('이번 판 '+attempt+' · '))+'최고 '+count+'/3  ·  돌파까지 유지</small></div></div>'
}
export function cutSummary(g:Game,paused=false){
 const card=objectiveCard(g.circuit.profile.run,g.relayCount)+supportBrief(g.circuit.profile)
 const power=g.power
 const route=power.route
 const status=power.fired?'서버 셧다운 성공':power.armed&&paused?'셧다운 준비 · 최종 보스 HP '+routing.finish+'% 이하':'전력 회로 '+power.count+'/3'
 const disrupted=paused&&g.trace.disruptedUntil>g.t?'<div class="trace-help">회복 교란 '+Math.ceil(g.trace.disruptedUntil-g.t)+'초 · 회복량과 주기적 보호막 −'+traceRules.reduction+'%<br>전원 차단이나 보스 약점 공략에 성공하면 해제돼요.</div>':''
 const guard=paused&&g.signature.coating(g)
 const extra=(guard?'<div class="station-tip">물감 코팅 · 접촉 피해 −'+Math.ceil(guard*100)+'%</div>':'')+disrupted+(power.count||route?'<div class="route-summary'+(power.fired?' shutdown':'')+'">'+(power.armed?powerIcon:routeIcon)+'<div><b>'+status+'</b>'+
  (power.count?'<span>'+power.label+'</span>':'')+
  (paused&&route?'<span>'+route.hint+'</span>':'')+'</div></div>':'')
 const r=g.relay
 const next=r?(g.t<r.start?'시작까지 '+Math.ceil(r.start-g.t)+'초':Math.ceil(r.until-g.t)+'초 남음'):Number.isFinite(g.nextRelay)?'다음 전원 '+Math.ceil(g.nextRelay-g.t)+'초 후':''
 if(!paused||!next||route)return card+extra
 return card+extra+'<div class="station-tip">'+stationArt(g.mission.chapter)+'<div>'+g.station.name+' · '+next+'<span>'+(r?.hint||g.station.hint)+'</span></div></div>'
}
export function powerDetails(r:Run){
 const stage=sector(r)
 const {leadEvery}=prediction(stage.chapter,r.difficulty)
 const enraged=rageInterval(stage.chapter,r.difficulty,leadEvery)
 const cards=grid.stations.map((s,i)=>'<div class="station-tip'+(i===stage.chapter?' current':'')+'">'+stationArt(i)+'<div>'+(i+1)+'장 · '+s.name+'<span>'+s.hint+'</span></div></div>')
 return '<p class="brief-intro">드래그로 이동하고 공격은 자동으로!<br>초록 보석으로 성장 · 전용 무기 1개와 액티브 2개<br>3,000마리 처치 후 최종 보스 등장 · 3분 안에 격파!</p>'+objectiveCard(r)+
  '<p>45초, 2분 15초, 3분 45초에 전원이 열려요. 전선을 따라가 18초 안에 차단하세요.</p>'+
  cards[stage.chapter]+
  '<p><b>최종 보스 · '+movesAt(stage.chapter,r.difficulty).length+'개 패턴</b>'+
  (r.difficulty?' · 추가 공격 「'+guardianMoves[stage.chapter][3+r.difficulty].name+'」':'')+
  '<br>'+breakChapters[stage.chapter].name+' · '+breakChapters[stage.chapter].hint+
  (canCounter(stage.chapter,r.difficulty)?'<br>실패 시 서버 역류 · '+pressure.counter.wind+'초 안에 붉은 띠를 가로질러 탈출하세요.':'')+
  (enraged<leadEvery?'<br>체력 50% 이하부터 '+enraged+'회마다 예측 조준해요. 경고가 뜨면 방향을 바꾸세요.':'')+
  '<br>성공 시 보스 체력 −'+duelRules.fracture+'%, 내 체력 +'+duelRules.heal+'%<br>약점 노출 '+duelRules.expose+'초 동안 공격 +'+duelRules.bonus+'% · 전원을 2개 이상 끄면 '+duelRules.extra+'초 연장<br>보스전 2분 경과 시 서버 과열 · 피해 +'+duelRules.heat+'%<br>약점을 '+duelRules.lastBreakAfter+'번 공략하면 과열 후 보스 체력 '+duelRules.fracture*2+'% 이하에서 마지막 기회가 한 번 더 열려요.</p>'+
  (traceRules.interval[r.difficulty]?'<p>AI 예측탄 · 이동 경로에 붉은 원이 표시돼요.<br>'+traceRules.wind+'초 안에 피하면 원 안의 일반 적이 '+traceRules.stun+'초 동안 기절해요.<br>체력 피해를 받으면 '+traceRules.disrupt[r.difficulty]+'초간 회복과 주기적 보호막 −'+traceRules.reduction+'%. 전원을 차단하면 해제돼요.</p>':'')+
  '<p>차단할 때마다 체력 20% 회복 · 35 G 획득<br>주변 일반 적을 밀어내고 탄환을 지워요.</p>'+
  '<div class="route-summary">'+routeIcon+'<div><b>보너스 · 전력 회로</b><span>차단 후 '+routing.seconds+'초 안에 한쪽을 밟으세요.</span></div></div>'+
  '<p>칼날은 중간·최종 보스 피해 +'+routing.attack+'%, 방패는 즉시 그리고 보스가 등장할 때마다 최대 체력의 '+routing.shield+'% 보호막을 줘요. 이번 전투에서만 누적돼요.</p>'+
  '<p>첫 회로는 고정, 두 번째는 이동, 마지막은 회전해요. 붉은 벽에 닿으면 중앙으로 돌아와 다시 도전하세요. 놓쳐도 차단은 유지돼요.</p>'+
  '<p>세 번 모두 회로를 얻으면 최종 보스 체력 '+routing.finish+'% 이하에서 금색 스위치가 열려요. 밟으면 즉시 승리!</p>'+
  '<details><summary>약화 유지 조건과 다른 챕터 보기</summary><p>전원 차단마다 다음 스킬 선택지 +1. 보유 유물과 전투 특성이 적용돼요. 로비 전용 강화와 자동 스킬은 로비에서만 발동해요.<br>쓰러져도 한 판 최고 기록이 남아요. 여러 판의 기록은 합산하지 않아요. 차단 기록을 갱신하면 해당 로비 보스전이 약해진 상태로 다시 시작돼요. 보스를 쓰러뜨리거나 환생하면 약화가 사라져요.</p>'+
  cards.filter((_,i)=>i!==stage.chapter).join('')+'</details>'
}
export function powerTag(r:Run){
 const t=targetFor(r),count=storedCuts(r,t)
 return t?count?targetName(t)+' 보스 HP −'+count*perCut+'%':targetName(t)+' 전원 차단 ›':r.outage?'약화 보관 중 ›':'전원 안내 ›'
}

import type {Game} from '../game'
import {sector,endStage,difficulties,type Run} from '../domain/campaign'
import {targetFor,targetName,storedCuts,reducedHp,perCut,cutLimit} from '../domain/outage'
import {bossMaxHp} from '../domain/encounter'
import {grid} from '../domain/powerGrid'
import {stationArt} from './gridArt'
import {guardian} from './guardians'
import './power.css'

const plug='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M8 3V9M16 3V9M4 9H20M6 9V12A6 6 0 0 0 18 12V9M12 18V22"/></svg>'
const format=(n:number)=>n.toLocaleString('ko-KR')
const ticks=(count:number)=>'<span class="cut-ticks">'+grid.times.map((_,i)=>'<i'+(i<count?' class="lit"':'')+'></i>').join('')+'</span>'
export function cutMeter(g:Game){
 const r=g.relay
 const state=r?g.t<r.start?'preview':'active':g.relayCount?'saved':'waiting'
 return '<div class="hud-power" data-state="'+state+'">'+plug+'전원 '+g.relayCount+'/'+cutLimit+ticks(g.relayCount)+'</div>'
}
export function cutMission(g:Game){
 const r=g.relay
 if(!r&&g.t<g.cutUntil){
  const text=g.powerTarget?'자동 보스 '+targetName(g.powerTarget)+' · 최대 HP −'+g.bestCuts*perCut+'%'+(g.previousCuts>=g.relayCount?' 유지':''):'파밍 보상 획득'
  return '<div class="grid-guide cut-success">'+stationArt(g.mission.chapter)+'<div><strong>전원 차단! '+g.relayCount+'/'+cutLimit+'</strong><b>회복 20% · +35 G</b><span>'+text+'</span></div></div>'
 }
 if(!r){
  const danger=g.boss?.guardian?.danger
  return (danger?'보스 피해 +'+danger+'% · 패턴 회피 시 해제':g.location)+'<div>'+g.objective+'</div>'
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
 const progress=preview?1-left/grid.preview:(r.step+r.fraction)/r.goal
 return '<div class="grid-guide" style="--accent:'+r.spec.color+'"><figure class="station-icon">'+stationArt(r.chapter)+bearing+'</figure>'+
  '<div><strong>'+r.spec.name+count+'</strong><b class="'+(!preview&&left<=5?'urgent':'')+'">'+time+'</b><span>'+hint+'</span></div>'+
  '<i style="width:'+Math.min(100,progress*100)+'%"></i></div>'
}
export function launchMessage(g:Game){
 return g.powerTarget?'전원 차단 목표 · 자동 보스 '+targetName(g.powerTarget)+' '+g.mission.story[1]:g.mission.story[0]+' · 파밍 출격'
}
function objectiveCard(r:Run,attempt?:number){
 const aim=targetFor(r)
 if(!aim)return '<div class="cut-card replay"><div><strong>파밍 출격'+(attempt===undefined?'':' · 전원 '+attempt+'/3')+'</strong><span>'+
  (r.cleared===endStage?(difficulties[r.difficulty+1]?'지도에서 다음 난이도로 이동하세요.':'모든 난이도를 돌파했습니다.'):'최고 진도에서 출격하면 자동 보스를 약화할 수 있어요.')+
  (r.outage?' '+difficulties[r.outage.difficulty].name+' '+targetName(r.outage)+' 약화 보관 중':'')+'</span></div></div>'
 const stage=sector({...r,cleared:aim.boss-1})
 const count=storedCuts(r,aim),base=bossMaxHp(stage)
 const hp=count?'최대 HP '+format(base)+' → '+format(reducedHp(base,count))+'  (−'+count*perCut+'%)':'1개당 HP −'+perCut+'% · 최대 −'+perCut*cutLimit+'%'
 return '<div class="cut-card" data-cuts="'+count+'">'+guardian(stage.chapter)+'<div>'+
  '<strong>자동 보스 '+targetName(aim)+' · '+stage.story[1]+'</strong><span>'+hp+'</span>'+
  '<small>'+ticks(count)+(attempt===undefined?'':('이번 판 '+attempt+' · '))+'최고 '+count+'/3  ·  돌파까지 유지</small></div></div>'
}
export function cutSummary(g:Game,paused=false){
 const card=objectiveCard(g.circuit.profile.run,g.relayCount)
 const r=g.relay
 const next=r?(g.t<r.start?'시작까지 '+Math.ceil(r.start-g.t)+'초':Math.ceil(r.until-g.t)+'초 남음'):Number.isFinite(g.nextRelay)?'다음 전원 '+Math.ceil(g.nextRelay-g.t)+'초 후':''
 if(!paused||!next)return card
 return card+'<div class="station-tip">'+stationArt(g.mission.chapter)+'<div>'+g.station.name+' · '+next+'<span>'+(r?.hint||g.station.hint)+'</span></div></div>'
}
export function powerDetails(r:Run){
 const stage=sector(r)
 const cards=grid.stations.map((s,i)=>'<div class="station-tip'+(i===stage.chapter?' current':'')+'">'+stationArt(i)+'<div>'+(i+1)+'장 · '+s.name+'<span>'+s.hint+'</span></div></div>')
 return '<h2>출격 · 서버 전원 차단</h2>'+
  '<p class="brief-intro">드래그로 이동하고 공격은 자동으로!<br>초록 보석으로 성장 · 전용 무기 1개와 액티브 2개<br>5분 생존 · 최종 보스 최대 2분 · 30초부터 장비</p>'+objectiveCard(r)+
  '<p>45초, 2분 15초, 3분 45초에 전원이 열려요. 전선을 따라가 18초 안에 차단하세요.</p>'+
  cards[stage.chapter]+
  '<p>차단할 때마다 체력 20% 회복 · 35 G 획득<br>주변 일반 적을 밀어내고 탄환을 지워요.</p>'+
  '<details><summary>약화 유지 조건과 다른 챕터 보기</summary><p>전원 차단마다 다음 스킬 선택지 +1. 로비 자동 강화와 유물은 출격에 적용되지 않아요.<br>쓰러져도 한 판 최고 기록이 남아요. 여러 판의 기록은 합산하지 않아요. 차단 기록을 갱신하면 해당 자동 보스전이 약해진 상태로 다시 시작돼요. 보스를 쓰러뜨리거나 환생하면 약화가 사라져요.</p>'+
  cards.filter((_,i)=>i!==stage.chapter).join('')+'</details>'
}
export function powerTag(r:Run){
 const t=targetFor(r),count=storedCuts(r,t)
 return t?count?targetName(t)+' 보스 HP −'+count*perCut+'%':targetName(t)+' 전원 차단 ›':r.outage?'약화 보관 중 ›':'전원 안내 ›'
}

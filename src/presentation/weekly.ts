import {crewGates} from '../domain/crewAccess'
import type {Game} from '../game'
import type {finishWeekly} from '../application/weekly'
import {heroes,gear,grades,type Profile} from '../meta'
import {layout,records,weekCaption,weekOf,weeklyRules as rules,qualifies,stamp,type WeeklyCard} from '../domain/weekly'
import {stationArt} from './gridArt'
import {guardian} from './guardians'
import {grid} from '../domain/powerGrid'
import {menuHeader} from './menuHeader'
import {gearArt} from '../gearArt'
import {lockIcon} from './autoArt'
import './weekly.css'

const total=(n:number)=>n.toLocaleString('ko-KR')
const tierColors=['#b0b5d1','#65ebfe','#cf95ff','#ffe473']
const symbols=[
 'M12 20H36V34H12ZM17 25H19M23 25H25M29 25H31M19 30H29',
 'M13 33Q19 32 17 27L30 15Q35 12 35 18L22 31Q21 37 13 33Z',
 'M22 15V32A5 4 0 1 1 21 28L22 18L33 15V28A5 4 0 1 1 32 24'
]
export function weeklyBadge(hero:number,badge:number){
 const tint=tierColors[badge]
 return `<svg viewBox="0 0 48 52" class="server-badge" aria-hidden="true" stroke="#17112b" stroke-width="2.6" stroke-linejoin="round">
  <path d="M11 24L5 48L15 43L20 50L26 27L28 50L34 43L43 48L37 22" fill="${badge?'#f35476':'#87869a'}"/>
  <path d="M24 3L31 11L43 8L39 32L24 43L9 32L5 8L17 11Z" fill="${tint}"/>
  <path fill="#39295f" stroke="#fff9cf" stroke-width="1.3" d="M24 10L38 15L35 30L24 38L13 30L10 15Z"/>
  <path d="${symbols[hero]}" stroke="${tint}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
 </svg>`
}
export function weeklyLabel(s:Profile){
 return (s.weekly.unlocked?weeklyBadge(s.run.pilot,s.weekly.careers[s.run.pilot].badge):lockIcon)+'<span>주간 서버</span> ›'
}
const objective='90초 생존 · 전원 2개 이상 · 예측탄 3회 이상 회피'
const points=rules.points
function scoreRules(){
 return `<details class="server-rules"><summary>점수와 배지 조건 보기</summary>
 <p>전원 1개당 ${total(points.relay)}점, 빠르게 끊으면 최대 ${points.quick}점 추가. 예측탄은 붉은 원 밖으로 피할 때마다 ${points.dodge}점이에요.</p>
 <p>완주하면 ${total(points.survival)}점에 남은 체력 비율로 최대 ${total(points.hp)}점을 더해요. 중도 포기는 기록하지 않아요.</p>
 <p>${objective}를 모두 달성하면 배지 획득! 다음 난이도는 모든 대원에게 열려요. 최고 배지와 열린 난이도는 유지돼요. 한 주에 세 대원 모두 배지를 따면 트리오 완성 횟수가 올라요.</p>
 <p>전투용 장비와 유물을 그대로 사용해요. 이번 도전에서는 전용 무기 Lv.3으로 싸우고 레벨업과 아이템 획득은 쉬어 가요. 로비 보스와 일반 전투 기록에는 영향을 주지 않아요.</p></details>`
}
export function weeklyRoom(panel:HTMLElement,s:Profile,start:(hero:number,tier:number)=>void,equipment:()=>void,hero=s.run.pilot,tier=s.weekly.access){
 let week=weekOf()
 const w=s.weekly
 panel.className='server-room rush-panel'
 function render(){
  week=weekOf()
  const map=layout(week),station=grid.stations[map.chapter]
  const best=records(w,week)[hero][tier],last=records(w,week-1)[hero][tier]
  const banner=`<div class="server-poster" style="--flare:${station.color}">
   <div><small>CH. ${map.chapter+1}　/　${map.formation.name}</small>
   <h3>${map.station}</h3><span>${weekCaption(week)}</span></div>${guardian(map.chapter)}</div>`
  const guide=`<div class="server-mission">${stationArt(map.chapter)}<div><b>${station.name} · 12 / 37 / 62초</b><span>${station.hint}</span></div></div>`
  const head=menuHeader('skills','주간 서버','90초 기록 도전',s)
  if(!w.unlocked){
   const best=s.bag.reduce<typeof s.bag[number]|undefined>((g,a)=>!g||a.rank>g.rank?a:g,undefined)
   panel.innerHTML=`<article>${head}<div class="server-scroll">${banner}
   <div class="server-lock">${best?gearArt(best.id):weeklyBadge(hero,3)}<h3>영원 장비 1개를 만들면 열려요</h3>
   <span>${best?'보유 최고 · '+grades[best.rank]+' '+gear[best.id].name:'장비를 모으고 합성해 등급을 올리세요.'}</span>
   <div>신화　›　초월　›　불멸　›　<b>영원</b></div></div>
   <div class="server-intro">매주 달라지는 서버에서 90초를 버텨 보세요. 대원마다 나만의 최고 기록을 세우고 배지를 모을 수 있어요.</div>
   ${guide}${scoreRules()}</div>
   <button class="server-go primary">장비 보러 가기</button></article>`
   panel.querySelector<HTMLButtonElement>('.server-go')!.onclick=equipment
   return
  }
  const stamps=week===w.week?w.stamps:[0,0,0]
  const pilots=heroes.map((h,i)=>{
   const allowed=s.characters.includes(h.name),badge=w.careers[i].badge
   return `<button data-runner="${i}" aria-pressed="${hero===i}" ${allowed?'':'disabled'}>
    <div class="crew-frame" data-pilot="${i}"></div>${weeklyBadge(i,badge)}<b>${stamps[i]?'✓ ':''}${h.name}</b>
    <small>${allowed?(badge?rules.tiers[badge-1].name+' 배지':'배지 미획득'):crewGates[i].stage}</small></button>`
  }).join('')
  const tiers=rules.tiers.map((level,i)=>`<button data-tier="${i}" aria-pressed="${tier===i}" ${i>w.access?'disabled':''}>${i>w.access?'잠김 · ':''}${level.name}</button>`).join('')
  const mark=w.careers[hero].badge
  const goal=mark<=tier?rules.tiers[tier].name+' 배지 도전':!stamps[hero]?'이번 주 대원 배지 도전':best?'이번 주 최고 기록을 넘어 보세요':'이번 주 첫 기록을 남겨 보세요'
  panel.innerHTML=`<article>${head}<div class="server-scroll">${banner}
   <div class="weekly-trio">이번 주 대원 배지 <b>${stamps.filter(Boolean).length} / 3</b> <span>트리오 완성 ${w.trios}회</span></div>
   <div class="server-pilots">${pilots}</div><div class="server-tiers">${tiers}</div>
   <div class="server-record"><div><small>이번 주 · ${heroes[hero].name} / ${rules.tiers[tier].name}</small>
    <b>${best?stamp(best)+'　'+total(best.points)+'점':'기록 없음'}</b></div>
    <span>${best?'차단 '+best.cuts+' · 회피 '+best.avoided:'도전 횟수 제한 없음'}<br>${last?'지난주 '+total(last.points)+'점':'최고 기록만 저장'}</span></div>
   <div class="server-objective"><b>${goal}</b><span>${objective}</span></div>
   ${guide}<div class="server-intro">${map.formation.hint} 붉은 원이 생기면 방향을 바꾸세요. 78초에는 경비대장이 나타나요.</div>
   ${scoreRules()}</div><button class="server-go primary">${heroes[hero].name} · ${rules.tiers[tier].name} 시작 <small>90초</small></button></article>`
  panel.querySelectorAll<HTMLButtonElement>('[data-runner]').forEach(b=>b.onclick=()=>{hero=Number(b.dataset.runner);render()})
  panel.querySelectorAll<HTMLButtonElement>('[data-tier]').forEach(b=>b.onclick=()=>{tier=Number(b.dataset.tier);render()})
  panel.querySelector<HTMLButtonElement>('.server-go')!.onclick=()=>{
   if(week!==weekOf()){render();return}
   start(hero,tier)
  }
 }
 render()
 return ()=>{if(weekOf()!==week)render()}
}

export function metric(c:WeeklyCard){
 return `<div class="server-stats">
  <div><small>전원 차단</small><b>${c.cuts} / 3</b><span>+${total(c.cuts*points.relay+c.quick)}</span></div>
  <div><small>예측탄 회피</small><b>${c.avoided} / ${c.fired}</b><span>+${total(c.avoided*points.dodge)}</span></div>
  <div><small>남은 체력</small><b>${(c.health/10).toFixed(1)}%</b><span>+${c.cleared?total(Math.round(c.health*points.hp/1000)):0}</span></div>
 </div>`
}
export function weeklyPause(g:Game){
 const card=g.weekly!.card(g)
 return `<div class="server-review"><h2>${g.weekly!.label} · 일시 정지</h2><b>${Math.ceil(g.timeLimit-g.t)}초 남음</b>
 ${metric(card)}<p>${objective}</p><small>지금 포기하면 이번 기록은 저장되지 않아요.</small></div>`
}
type Receipt=NonNullable<ReturnType<typeof finishWeekly>>
export function weeklyResult(g:Game,receipt:Receipt){
 const {card:c,improved,previous,badge,opened,trio}=receipt
 const {tier,week}=g.weekly!
 const gain=previous?c.points-previous.points:0
 const hint=!c.cleared?(g.lastImpact==='trace'?'붉은 원이 뜬 뒤 방향을 바꾸세요.':g.lastImpact==='boss'?'마지막 12초는 보스 공격을 피하는 데 집중하세요.':'포위되기 전에 한쪽으로 길을 내고 전원 차단으로 회복하세요.'):
  c.cuts<2?'화살표를 따라 전원을 2개 이상 끊으세요.':c.avoided<3?'예측탄을 3번 이상 피하면 배지를 받아요.':
   c.cuts<3?'세 번째 전원을 끊으면 1,500점 이상을 더 받아요.':c.avoided<6?'예측탄을 한 번 더 피하면 400점 추가!':
    c.health<980?'마지막 공격을 피해서 체력 점수를 더 올려 보세요.':'전원이 켜지기 전부터 이동해 속도 보너스를 노리세요.'
 const best=previous&&!improved?previous:c
 return `<div class="server-review">
 <div class="review-star">${weeklyBadge(g.hero,qualifies(c)?tier+1:0)}<div>
 <small>${heroes[g.hero].name} · ${rules.tiers[tier].name} · ${c.seconds}초</small>
 <h2>${c.cleared?'서버 돌파 · '+stamp(c):'서버 연결 종료'}</h2></div></div>
 <div class="server-total"><small>${!previous?'첫 기록':improved?'개인 기록 경신':'이번 도전'}</small>
 <strong>${total(c.points)}점</strong><small>${previous?'종전 '+total(previous.points)+'점　'+(gain>0?'+':'')+total(gain):'이번 주 최고 '+total(best.points)+'점'}</small></div>
 ${metric(c)}<small>속도 보너스 +${c.quick} 포함 · 생존 +${c.cleared?total(points.survival):'0'}</small>
 ${trio?'<div class="server-prize">이번 주 트리오 완성!</div>':''}
 ${badge||opened?'<div class="server-prize">'+(badge?rules.tiers[tier].name+' 배지 획득! ':'')+(opened?rules.tiers[tier+1].name+' 해금':'')+'</div>':''}
 <p>${weekOf()===week?hint:'주간 코스가 교체됐어요. 이 기록은 지난주에 남겼어요.'}</p></div>`
}

import {lootLinks} from './lootReview'
import {bossDebrief} from './bossReadiness'
import {nextRecruit} from '../domain/crewAccess'
import {debriefPin} from './evolution'
import {income} from '../domain/economy'
import {nextDiscovery,duration,unlockTime} from '../domain/discovery'
import {fieldSkills,allCombos} from '../domain/arsenal'
import type {Game} from '../game'
import type {settleSortie} from '../application/sortie'
import {gearTile} from './gearMarks'
import {compareItems} from '../domain/autoEquip'
import {amount,payout} from './menuHeader'
import {sortieHeader,clock} from './sortieHud'
import {concertScene} from './concertBook'
import {cutSummary} from './powerUI'
import {lobbyIcon} from './lobbyArt'

type Receipt=NonNullable<ReturnType<typeof settleSortie>>

function nextGoal(g:Game){
 if(g.won)return '보스를 쓰러뜨렸어요. 새 장비를 확인하세요.'
 if(g.timedOut)return '3분 안에 보스를 처치해야 해요. 청록색 표식을 공략하면 보스가 잠시 무방비 상태가 돼요.'
 if(g.hp<=0){
  if(g.lastImpact==='trace')return '예측탄에 쓰러졌어요. 붉은 원이 뜬 뒤 방향을 바꾸세요.'
  if(g.lastImpact==='shot')return '적의 탄환에 맞았어요. 탄막과 직각으로 움직여 보세요.'
  if(g.lastImpact==='boss')return '보스 기술에 쓰러졌어요. 도감에서 패턴을 연습해 보세요.'
  if(g.lastImpact==='contact'&&g.t>=30)return '적과 부딪혀 쓰러졌어요. 포위되기 전 한쪽으로 길을 내세요.'
  return g.t<30?'초록 보석을 모으고 30초를 버티면 장비를 얻어요.':'위험 표시를 피하고 전원을 차단해 체력을 회복하세요.'
 }
 const s=g.circuit.profile
 if(g.t<30)return '다음 목표 · 한 판에 30초 생존하면 장비 획득'
 const next=nextRecruit(s)
 if(next)return '다음 대원 · '+next.name+'은 '+next.stage+' 돌파 또는 캐릭터 뽑기로 합류'
 return '계정 성장과 장비는 유지돼요. 전투 스킬은 매 판 새로 골라요.'
}

export function settlement(g:Game,result:Receipt,available:number,passCount=0){
 const {gains:a}=result
 const next=nextDiscovery(g.circuit.profile)
 const discoveries=a.unlocked.map(i=>fieldSkills[i].name)
 const learned=Array.from(g.circuit.evo,i=>(g.discoveries.has(i)?'★ ':'')+allCombos[i].name)
 const progress=(a.systems.length?'<b class="result-unlock">새로 열림 · '+a.systems.join(' / ')+'</b>':'')+
  (discoveries.length?'<b>스킬 해금 · '+discoveries.join(' / ')+'</b>':'')+
  (learned.length?'<div>이번 판 진화 · '+learned.join(' / ')+'</div>':'')+
  (next?'<small>다음 스킬 · '+fieldSkills[next.id].name+'까지 '+duration(unlockTime(g.circuit.profile,next.id))+'</small>':'')
 const title=g.won?'서버 방어망 파괴 성공':g.timedOut?'시간 초과 · 작전 실패':g.hp<=0?'체력 소진 · 작전 종료':'전투 정산'
 const headline=!g.won&&!g.timedOut&&g.relayCount?'전원 '+g.relayCount+'개 차단!':title
 const stamp=g.timedOut?'최종 보스 미처치':!g.won&&g.relayCount?title:'작전 정산'
 const cover='<div class="report-cover">'+concertScene(g.mission.chapter,!!g.relayCount||g.won)+sortieHeader(g,headline,(g.test?'TEST · ':'')+stamp+' · '+g.location)+'</div>'
 const defense=g.circuit.contacts?'<small class="defense-tally">피격 '+g.circuit.contacts+'회 · 보호막 흡수 '+Math.round(g.circuit.absorbed)+' · 체력 피해 '+Math.round(g.circuit.lost)+'</small>':''
 const trace=g.trace.fired?'<small class="defense-tally">예측탄 회피 '+g.trace.avoided+'/'+g.trace.fired+' · 적 '+g.trace.stunned+'마리 기절</small>':''
 const {restored,executions}=g.circuit.relics
 const relics=restored||executions?'<small class="defense-tally">L 유물'+(restored?' · 부활 1회':'')+(executions?' · 정예·보스 처형 '+executions+'회':'')+'</small>':''
 const level=a.before===a.after?'Lv.'+a.after:'Lv.'+a.before+' → '+a.after
 const {swap}=compareItems(g.circuit.profile,g.hero)
 const pieces=a.gear.map(v=>'<div class="tiny-gear">'+gearTile(v,swap(v))+'</div>').join('')
 const equipment=a.items?'<button data-result="equipment"><div class="earned-items">'+pieces+'</div><div>장비 '+a.items+'개 획득<small>'+(a.fused?'자동 합성 '+a.fused+'회 · ':'')+'가방 열기 ›</small></div></button>':''
 const awards=available?'<button data-result="goals">'+lobbyIcon('cup')+'업적 보상 '+available+'개 ›</button>':''
 const pass=passCount?'<button data-result="pass">'+lobbyIcon('bag')+'패스 보상 '+passCount+'개 ›</button>':''
 return '<div class="sortie-report" data-outcome="'+(g.won?'victory':g.timedOut?'timeout':g.hp<=0?'down':g.relayCount?'cut':'return')+'">'+cover+
  '<div class="receipt"><div>계정 EXP +'+amount(a.xp)+'<b>'+level+'</b><small>전장 골드 +'+Math.round(g.rewardBonus*100)+'%</small></div>'+
  '<div class="pay-row">'+payout(a.gold,a.blue,a.red,0,true)+'</div></div>'+
  (a.boost||a.scrolls?'<b class="result-unlock">'+[a.boost?'로비 전투 ×'+income.rush.speed+' +'+duration(Math.ceil(a.boost/(income.rush.speed-1))):'',a.scrolls?'부위 스크롤 +'+a.scrolls:''].filter(Boolean).join(' · ')+'</b>':'')+
  (result.bestTime?'<b class="result-unlock">챕터 최단 격파 · '+(result.bestTime.ms/1000).toFixed(2)+'초 · 평균 +'+Number(result.bestTime.average.toFixed(1))+'</b>':'')+
  (g.duel?'<div class="duel-receipt"><b>보스전 '+clock(Math.max(0,g.t-g.duel.started))+'</b>약점 공략 '+g.duel.clears+'회</div>':'')+
  bossDebrief(g)+cutSummary(g)+debriefPin(g)+lootLinks(a.report)+(progress?'<div class="discovery">'+progress+'</div>':'')+
  (a.special.length?'<div class="rare-find">★ 자동 잠금 · '+a.special.join(' · ')+'</div>':'')+
  '<div class="result-goal">'+nextGoal(g)+relics+defense+trace+'</div></div>'+
  (equipment||awards||pass?'<div class="result-links">'+equipment+awards+pass+'</div>':'')
}

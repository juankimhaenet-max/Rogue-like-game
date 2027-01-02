import {crewGates} from '../domain/crewAccess'
import {refund} from '../domain/relics'
import {chapterTask,fieldShield,gates,itemPool,canInvest,routeHint,stageGoal} from '../domain/progression'
import {upcoming} from '../domain/pilotGrowth'
import {duration,progressToNext} from '../domain/discovery'
import {difficulties,rules} from '../domain/campaign'
import {fieldSkills} from '../domain/arsenal'
import {heroes,sets,type Profile} from '../meta'
import {lobbyIcon} from './lobbyArt'
import {levelHint} from './skillRoom'

export function supportBrief(s:Profile){
 const t=chapterTask(s),shield=fieldShield(s)
 const next=gates.shieldAt.find(n=>n+(t.index*rules.length)>s.run.best)
 const aim=t.ready?'지원 중':('차단 '+t.mark.cuts+'/'+t.needed+(t.boss?' · 보스 '+(t.mark.won?'처치':'미처치'):''))
 return '<div class="cross-support'+(t.ready?' helped':'')+'">'+
  '<b>'+difficulties[s.run.difficulty].name+' '+t.chapter+'장 <em>'+aim+'</em></b>'+
  '<div>'+lobbyIcon('switch')+'<span>전투 → 로비<small>'+(t.ready?'이 장의 모든 구역에 적용 중':t.condition+' 달성 시')+
  '<br>적 공격력 −'+gates.weaken+'% · 보스 시간 +'+gates.extraTime+'초</small></span></div>'+
  '<div>'+lobbyIcon('shield')+'<span>로비 → 전투<small>시작 보호막 '+(shield?'+'+shield+'%':'없음')+
  (next?' · '+stageGoal(t.index*rules.length+next)+' 시 +'+(shield+gates.shieldPer)+'%':' · 최대')+'</small></span></div></div>'
}

export function journeyGuide(s:Profile){
 const next=upcoming(s),p=progressToNext(s),pool=itemPool(s)
 const rows:string[]=[]
 const line=(name:string,hint:string)=>rows.push('<div class="journey-item"><b>'+name+'</b><small>'+hint+'</small></div>')
 for(const gate of crewGates){
  if(!s.characters.includes(gate.name))line(gate.name+' 합류 · Lv.'+gate.startLevel,gate.stage+' 완료 또는 캐릭터 뽑기 · '+(gate.required-s.run.best)+'구역 남음')
 }
 if(next)line(heroes[s.run.pilot].name+' · '+next.name,'로비 자동 스킬 · '+levelHint(s,s.run.pilot,next.index))
 if(p)line('전투 스킬 · '+fieldSkills[p.id].name,'전투에서 '+duration(p.remaining)+' 더 생존')
 if(s.run.best<gates.forge)line('고유 무기 강화',stageGoal(gates.forge)+' · 여분 장비를 분해해 부품 획득')
 if(!canInvest(s))line('전투 특성','전투 1회 정산 + ('+routeHint(gates.talent,60)+')')
 if(pool<gates.gear.length)line('장비 · '+sets[pool].name,routeHint(gates.gear[pool],gates.gearSeconds[pool]))
 return supportBrief(s)+
  '<p class="journey-hint">전투에서 쓰러져도 한 판 최고 차단 기록은 남아요. 챕터 지원은 같은 난이도와 같은 장에서 계속 적용돼요.</p>'+
  '<h3>다음 해금</h3>'+rows.join('')+(rows.length?'':'<p>기본 성장 기능을 모두 해금했어요!</p>')+
  '<h3>뽑기와 성장</h3><p class="journey-hint">캐릭터는 뽑으면 즉시 합류하고 중복 시 자동 승성해요. 이지 5장과 10장 첫 돌파로도 틴트와 리프를 얻어요. 이미 합류했다면 중복 보상을 받아요.<br>자동 스킬 뽑기는 로비에서 쓰는 대원 전용 스킬을 강화해요. 잠긴 스킬은 해금 후 반영돼요.<br>공용 스킬은 뽑기에서 중복 없이 해금해요. 처음 뽑은 스킬에는 NEW가 붙어요. 스킬을 눌러 살펴보거나 모두 확인을 누르면 표시가 사라져요. 세 대원의 직접 전투에서만 카드로 등장하며 매판 Lv.1부터 키워요. 고른 카드는 다음 선택에도 자주 등장해요. 스킬 메뉴에서 세 가지 진화를 보고 목표를 고정할 수 있어요.<br>고급 장비는 해금한 세트의 SR~L 장비를 가방에 지급해요. 캐릭터·스킬·고급 장비는 레드다이아를 사용해요.</p>'+
  '<p class="journey-hint">유물은 S · SR · SSR · L 등급에 각각 3종이 있어요. 등급은 고정이고 별이 늘면 효과가 강해져요. 진열장에서 유물을 눌러 발동 조건을 확인하세요.<br>티켓 1장으로 1회 뽑아요. 다음 단계 숫자만큼 더 모으면 단계가 올라요. 6단계부터 빨간 별로 바뀌고 10단계(누적 55개)부터는 중복 한 개당 레드다이아 '+refund+'개를 받아요. 로비와 전투에 자동 적용돼요.</p>'
}

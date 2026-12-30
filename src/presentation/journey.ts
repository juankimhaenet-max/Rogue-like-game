import {crewGates} from '../domain/crewAccess'
import {chapterTask,fieldShield,gates,itemPool,canCraft,canInvest,relicOpen,routeHint,stageGoal} from '../domain/progression'
import {families} from '../domain/relics'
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
 const next=upcoming(s),p=progressToNext(s),pool=itemPool(s),family=families.findIndex((_,i)=>!relicOpen(s,i*3))
 const rows:string[]=[]
 const line=(name:string,hint:string)=>rows.push('<div class="journey-item"><b>'+name+'</b><small>'+hint+'</small></div>')
 for(const gate of crewGates){
  if(!s.characters.includes(gate.name))line(gate.name+' 합류 · Lv.'+gate.startLevel,'로비 '+gate.stage+' 완료 · '+(gate.required-s.run.best)+'구역 남음')
 }
 if(next)line(heroes[s.run.pilot].name+' · '+next.name,'로비 자동 스킬 · '+levelHint(s,s.run.pilot,next.index))
 if(p)line('전투 스킬 · '+fieldSkills[p.id].name,'전투에서 '+duration(p.remaining)+' 더 생존')
 if(s.run.best<gates.forge)line('고유 무기 강화',stageGoal(gates.forge)+' · 여분 장비를 분해해 부품 획득')
 if(!canCraft(s))line('장비 조립',routeHint(gates.craft,120))
 if(!canInvest(s))line('전투 특성','전투 1회 정산 + ('+routeHint(gates.talent,60)+')')
 if(pool<gates.gear.length)line('장비 · '+sets[pool].name,routeHint(gates.gear[pool],gates.gearSeconds[pool]))
 if(family>=0)line('유물 · '+families[family].name,routeHint(gates.relics[family],gates.relicSeconds[family]))
 return supportBrief(s)+
  '<p class="journey-hint">전투에서 쓰러져도 한 판 최고 차단 기록은 남아요. 챕터 지원은 같은 난이도와 같은 장에서 계속 적용돼요.</p>'+
  '<h3>다음 해금</h3>'+rows.join('')+(rows.length?'':'<p>기본 성장 기능을 모두 해금했어요!</p>')+
  '<p class="journey-hint">장비와 복원한 유물은 함께 써요. 유물 장착은 모드마다 따로 저장돼요.<br>로비에서는 대원을 키우고, 전투에서는 생존 시간으로 스킬을 모으세요.</p>'
}

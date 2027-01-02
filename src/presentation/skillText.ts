import {commonFieldLabel,commonFor,commonIndex} from '../domain/sharedSkills'
import {effect,volleyPower} from '../domain/skillEffects'
import {skillGain,balance} from '../meta'
import {fieldSkills as skills} from '../domain/arsenal'

// Describe the total at the selected skill level, before gear and other buffs.
const format=(n:number)=>String(Number(n.toFixed(2)))
const percent=(n:number)=>format(100*n)+'%'
export function skillText(id:number,level:number,cap=3){
 const d=skills[id]
 if(commonFor(id))return commonFieldLabel(commonIndex(id),level)
 let n=0
 for(let i=0;i<level;i++)n+=skillGain(id,i,cap)
 switch(d.stat){
  case 'attack':return '공격력 +'+n+'%'
  case 'haste':return '무기 대기시간 −'+n+'%'
  case 'crit':return '치명타 확률 +'+format(n)+'%'
  case 'power':return '치명타 피해 +'+n+'%'
  case 'hp':return '최대 체력 +'+Math.round(n)+' · 증가량만큼 회복'
  case 'speed':return '이동 속도 +'+format(n)+'%'
  case 'armor':case 'drone':return '받는 피해 −'+n
  case 'evade':return '회피 확률 +'+n+'%'
  case 'extra':return '4회 적중마다 피해 '+percent(effect.extra(n))+' 추가'
  case 'burst':return '5회 적중마다 '+percent(effect.burst(n))+' 위력으로 재타격'
  case 'pierce':return '물감 관통 +'+Math.floor(n)+' · 무기 위력 계수 +'+percent(.025*n)
  case 'chain':return '연쇄 방전 위력 '+16*n+' · 주변 피해 18'
  case 'splash':return '3회 적중마다 주변 피해 '+15*n
  case 'track':return '가장 가까운 적 추적 · 위력 '+16*n
  case 'range':return '공격 범위 +'+n+'%'
  case 'boom':return '5회 적중마다 폭발 피해 '+32*n
  case 'fire':return '초당 화상 피해 '+5*n+' · 최대 4중첩'
  case 'cold':return '3회 적중 시 일반 적 '+format(effect.cold(n))+'초 빙결'
  case 'bolt':return '4회 적중마다 방전 피해 '+20*n
  case 'poison':return '3초간 매초 독 피해 '+7*n
  case 'bleed':return '2초간 매초 출혈 피해 '+6*n
  case 'curse':return '3초간 적이 받는 피해 +'+percent(effect.curse(n))
  case 'leech':return '적중 시 피해의 '+percent(effect.leech(n))+' 흡수'
  case 'regen':return '초당 체력 '+format(effect.regen(n))+' 회복'
  case 'shield':return '전용기 충전 시 보호막 +'+effect.shield(n)+(cap===3?' · 자동 충전 한도 '+balance.sortie.pulseShield+'%':'')
  case 'phase':return '피격 직후 무적 +'+format(effect.phase(n))+'초'
  case 'revive':return '체력 '+(41+4*(cap===3?2*level-1:level))+'%로 부활 · '+n+'회'
  case 'harvest':return '20마리 처치마다 체력 '+format(n)+' 회복'
  case 'thorns':return '피격 시 피해의 '+percent(n*2)+'로 반격'
  case 'pet':return '드론 일제 사격 · 위력 '+format(volleyPower({pet:n}))
  case 'medic':return '메딕 드론이 초당 체력 '+format(effect.medic(n))+' 회복'
  case 'elemental':return '편대 사격에 화상 부여 · 위력 +'+format(volleyPower({elemental:n}))
  case 'orbit':return '주변 적을 회전 칼날로 타격 · 위력 '+22*n
  case 'fury':return '체력 35% 미만 시 공격 +'+15*n+'% · 가속 +12%'
  case 'rush':return '8마리 처치 시 '+format(effect.rush(n))+'초간 가속 +12%'
  case 'assassin':return '치명타 2회마다 주변에 '+percent(effect.assassin(n))+' 피해'
  case 'stack':return '화상 3중첩 시 폭발 피해 '+36*n
  case 'surge':return '12초마다 3초간 공격력 +'+14*n+'%'
  case 'reset':return '8마리 처치 시 재사용 −'+format(effect.reset(n))+'초'
  case 'push':return '키보드 타격 시 일반 적을 '+n+'만큼 밀어내요'
  case 'repeat':return '키보드 3회마다 타격 피해 +'+n+'%'
  case 'coat':return '2초 내 같은 적에게 물감 피해 +'+n+'%'
  case 'twin':return '두 번 쏠 때마다 위력 '+n+'% 물감 추가'
  case 'bass':return '음파로 일반 적 1.4초간 '+n+'% 둔화'
  case 'solo':return '마법진 안에 적 3마리 이하 시 피해 +'+n+'%'
  case 'hunter':return '엘리트·보스에게 피해 +'+n+'%'
  case 'execute':return '체력 '+n+'% 이하 일반 적 처형'
  case 'reserve':return '체력 30% 이하 시 보호막 +'+n+' · 24초 재사용'
  default:return d.desc
 }
}

import {balance,slots} from '../meta'
import type {Game} from '../game'
import {routing} from '../domain/powerRoute'
import {wornPieces} from '../domain/gearCatalog'
import {bossLoadout,bossRules} from '../domain/sortieBoss'

type Rules=ReturnType<typeof bossRules>
const level=(n:number)=>'+'+Number(n.toFixed(1))

export function readiness(r:Rules){
 const short=r.average<r.recommended
 return '<div class="boss-readiness'+(short?' short':'')+'"><div>최종 보스 피해 <strong>+'+r.percent+'%</strong></div>'+
  '<div>평균 강화 '+level(r.average)+' · <strong>권장 +'+r.recommended+'</strong></div></div>'
}

// The readout belongs to the completed attempt. The link, however, must
// still make sense after the player visits the bag and reopens the receipt.
function retryTip(g:Game,recommended:number,average:number){
 const pieces=wornPieces(g.circuit.profile)
 if(pieces.some(g=>!g))return '<small>장비 가방에서 빈 부위부터 채워 보세요.</small>'
 if(average>=recommended){
  const cast=g.boss?.guardian?.cast
  if(cast&&g.lastImpact==='boss'&&g.hp<=0){
   return '<button data-dodge>'+cast.skill.name+' 회피 연습 ›</button>'
  }
  const opening=g.finalRules?.opening
  if(g.timedOut&&opening&&!g.openings)return '<small>전원 '+opening.cuts+'회 차단 후 보스전 '+opening.after+'초부터 패턴을 피하면 '+opening.seconds+'초간 피해 +'+opening.bonus+'%</small>'
  const hint=g.power.armed?'보스 체력 '+routing.finish+'% 이하에서 금색 스위치를 밟으세요.':'전원을 차단하고 칼날 회로를 밟아 보세요.'
  return '<small>권장 강화 도달 · '+hint+'</small>'
 }
 let slot=-1
 for(const [i,g] of pieces.entries()){
  if(g&&g.lv<recommended&&g.lv<balance.gearCaps[g.rank]&&(slot<0||g.lv<pieces[slot]!.lv))slot=i
 }
 const piece=pieces[slot]
 if(!piece)return '<small>더 높은 등급으로 합성하면 강화 한도가 올라요.</small>'
 return '<button data-improve="'+piece.uid+'">'+slots[slot]+' +'+piece.lv+' → +'+(piece.lv+1)+' 강화 보기 ›</button>'
}

export function bossDebrief(g:Game){
 const r=g.finalRules,boss=g.boss
 if(!r||g.won||!boss||boss.id!==10||!(g.timedOut||g.hp<=0))return ''
 const left=Math.ceil(Math.max(0,Math.min(1,boss.hp/boss.max))*100)
 const current=bossLoadout(g.circuit.profile)
 const changed=current.percent!==r.percent?'<small>재도전 시 장비 보너스 +'+current.percent+'%</small>':''
 return '<div class="boss-rematch"><b>최종 보스 체력 '+left+'% 남음</b>'+readiness(r)+changed+
  retryTip(g,r.recommended,current.average)+'</div>'
}

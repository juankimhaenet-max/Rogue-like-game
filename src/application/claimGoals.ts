import {dayKey} from '../domain/growth'
import {goals} from '../domain/goals'
import {loot,type Profile} from '../meta'

export function claimGoals(s:Profile,ids:number[]|'all'){
 const tasks=goals(s).filter(t=>t.ready&&(ids==='all'||ids.includes(t.id)))
 if(!tasks.length)return '현재 받을 수 있는 보상이 없어요.'
 const gold=s.gold,blue=s.alloy,red=s.core
 let boxes=0
 for(const t of tasks){
  if(t.id<4)s.ach.push(t.id)
  else if(t.id===13)s.free=dayKey()
  else if(t.group===0)s.goals.daily.push(t.id)
  else s.goals.claimed.push(t.id)
  s.gold+=t.gold;s.alloy+=t.blue;s.core+=t.red
  boxes+=t.boxes
 }
 if(boxes){
  loot(s,boxes,s.run.pilot)
  // New discoveries in the opened boxes can immediately grant collection rewards.
  if(ids==='all'){
   const discovered=goals(s).filter(t=>t.ready&&t.group===4)
   if(discovered.length)claimGoals(s,discovered.map(t=>t.id))
  }
 }
 const parts=[s.gold>gold?(s.gold-gold)+' G':'',s.alloy>blue?'다이아 '+(s.alloy-blue):'',s.core>red?'레드다이아 '+(s.core-red):'',boxes?'상자 '+boxes+'개 개봉':'']
 return '수령 완료 · '+parts.filter(Boolean).join(' · ')
}

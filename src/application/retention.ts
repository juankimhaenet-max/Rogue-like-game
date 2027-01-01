import {balance,type Profile} from '../meta'
import {gameTime} from '../infrastructure/gameTime'
import {dayIndex,weekIndex,growthRules as rules,isMember,rollover,validTime,type Mission} from '../domain/growth'
import {claimSupplies,rewardTransaction} from './growth'
import {timeValue} from './expedition'
export function calendar(s:Profile,ms=gameTime()){
 const g=s.growth,current=g.day===dayIndex(ms),weekly=g.week===weekIndex(ms),ok=validTime(s,ms)
 const check=ok&&(!current||!g.today.check),today=rules.daily
 const bonus=(g.visits+Number(check))%today.cycle===0
 const missions=rules.weekly.map(m=>{
  const progress=weekly?Math.min(m.target,Math.floor(g.missions[m.key as Mission])):0
  const taken=weekly&&g.missions.done.includes(m.key)
  const name=m.key==='growth'&&s.smith.levels.every(n=>n===Math.max(...balance.gearCaps))?'무기 개조·잉여 재료 정리':m.name
  return {...m,name,progress,taken,ready:ok&&!taken&&progress>=m.target,gold:timeValue(s,m.minutes*60)}
 })
 const premium=ok&&isMember(s,ms)&&(!current||!g.today.member)
 const count=Number(check)+Number(premium)+missions.filter(m=>m.ready).length
 return {ok,check,missions,premium,count,today,bonus,day:g.visits+Number(check),gold:timeValue(s,today.minutes*60)}
}
export function collectCalendar(s:Profile,save:()=>boolean,ms=gameTime()){
 const c=calendar(s,ms)
 if(!c.count)return
 return rewardTransaction(s,save,()=>{
  if(!rollover(s,ms))return
  const g=s.growth,d=c.today,results=[]
  if(c.check){
   g.today.check=true;g.visits++
   results.push(claimSupplies(s,'check',d.minutes,d.diamonds,d.red,d.scrolls,c.bonus?d.seventhTickets:0,d.boxes,ms))
  }
  if(c.premium){
   g.today.member=true
   results.push(claimSupplies(s,'member-daily',0,0,rules.member.dailyRed,0,0,0,ms))
  }
  for(const w of c.missions)if(w.ready){
   g.missions.done.push(w.key)
   results.push(claimSupplies(s,'week-'+w.key,w.minutes,0,w.red,w.scrolls,w.tickets,0,ms))
  }
  return results
 })
}

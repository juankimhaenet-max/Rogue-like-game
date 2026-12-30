import {Game} from '../game'
import {heroes,type Profile} from '../meta'
import {rules} from '../domain/campaign'
import {WeeklyCourse} from '../domain/weeklyCourse'
import {weekOf,register,weeklyRules} from '../domain/weekly'

export function enterWeekly(s:Profile,hero:number,tier:number,sound:(frequency:number)=>void,now=Date.now()){
 const w=s.weekly
 if(!w.unlocked||!weeklyRules.tiers[tier]||tier>w.access||!heroes[hero]||!s.characters.includes(heroes[hero].name))return
 const course=new WeeklyCourse(weekOf(now),tier)
 // Only equipment, collected relics and pilot stats cross over. Use a separate map and save clock.
 const run={...s.run,pilot:hero,cleared:(course.map.chapter+1)*rules.length-1,difficulty:4,outage:null}
 return new Game([],sound,hero,0,{...s,run},false,course)
}
export function finishWeekly(s:Profile,g:Game){
 const course=g.weekly
 if(!course||course.ranked||course.settled||g.target||g.god||g.campaignMode||g.hp>0&&!g.timedOut)return
 course.settled=true
 return register(s.weekly,course.week,g.hero,course.tier,course.card(g))
}

import {Game} from '../game'
import {initial,give} from '../meta'
import {WeeklyCourse} from '../domain/weeklyCourse'
import {weeklyRules,weekOf} from '../domain/weekly'
import {rules} from '../domain/campaign'
export {weekOf}

export const leagueFrames=weeklyRules.seconds*60
const circle='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
const axes=Array.from(circle,(_,k)=>[Math.cos(k*Math.PI/32),Math.sin(k*Math.PI/32)] as const)
const idle=[0,0] as const
const stick=(c:string)=>c==='.'?idle:axes[circle.indexOf(c)]

// One fixed loadout and camera, no player-supplied stats or unlocks. The
// browser and the server run this same game with the same quantized inputs.
export function leagueGame(week:number,sound:(frequency:number)=>void=()=>{}){
 const s=initial(),course=new WeeklyCourse(week,0)
 course.ranked=true
 s.crew[0]={lv:20,star:4,awake:1}
 for(let k=0;k<8;k++){
  s.smith.levels[k]=45
  s.load[k]=give(s,k*6+(k+1)%6,8).uid
 }
 Object.assign(s.run,{pilot:0,difficulty:4,cleared:(course.map.chapter+1)*rules.length-1})
 return new Game([],sound,0,0,s,false,course)
}
export function leagueTick(g:Game,x:number,y:number){
 const c=x||y?circle[Math.round(Math.atan2(y,x)*32/Math.PI)&63]:'.'
 g.weekly!.inputs+=c
 g.tick(1/60,...stick(c))
}
export function replay(week:number,inputs:string){
 if(!Number.isSafeInteger(week)||week<0||typeof inputs!=='string'||inputs.length!==leagueFrames||/[^A-Za-z0-9_.-]/.test(inputs))return
 const g=leagueGame(week)
 for(const c of inputs){
  g.tick(1/60,...stick(c))
  if(g.hp<=0||g.choices.length)return
 }
 const card=g.weekly!.card(g)
 if(!card.cleared||!g.timedOut||card.fired!==weeklyRules.traces.length)return
 return card
}

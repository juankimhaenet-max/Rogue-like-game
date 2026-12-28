import {bonus} from './training'
import {canEquipSkill} from './traits'
import rules from '../data/campaign.json'
export {rules}
export const endStage=rules.length*rules.chapters.length
export function fresh(){
 return {cleared:0,best:0,cycles:0,xp:0,peak:0,last:0,seconds:0,progress:0,attempt:0,stuck:false,
  weapon:-1,trainingTarget:0,research:Array<number>(40).fill(0),skills:[] as number[],pilot:0}
}
export type Run=ReturnType<typeof fresh>
export function level(r:Run){return 1+Math.floor(Math.sqrt(r.xp/100))}
export const multiplier=(r:Run)=>1+r.cycles*rules.bonus
export const tier=(power:number)=>rules.thresholds.filter(x=>x<=power).length-1
export function basePower(r:Run,stats:Record<string,number>,up:number[]){
 const score=Object.entries(stats).reduce((sum,[k,v])=>sum+v*(k==='hp'?4:6),0)
 return Math.max(1,Math.round((score+up.reduce((a,b,i)=>a+bonus(i,b)/bonus(i,1)*22,0)+100)*(1+.08*(level(r)-1))))
}
export function sector(r:Run){
 const n=Math.min(endStage,r.cleared+1),chapter=Math.floor((n-1)/rules.length)
 const boss=n%5===0,required=Math.round(425*Math.pow(1.0105,n-1))
 return {n,chapter,boss,required,part:(n-1)%rules.length+1,story:rules.chapters[chapter]}
}
export function output(r:Run,power:number){
 return Math.round(power*multiplier(r)*(1+r.skills.filter(i=>canEquipSkill(r.pilot,i)).reduce((a,i)=>a+Math.min(5,Math.floor(r.research[i]/50))*.04,0)))
}
export function rebirth(r:Run){
 if(r.cleared<rules.rebirthAt)return false
 r.cycles++;r.cleared=r.attempt=r.progress=0;r.stuck=false
 return true
}
export function elapsed(r:Run,now:number){
 const seconds=r.last?Math.min(rules.offlineHours*3600,Math.max(0,(now-r.last)/1000)):0
 r.last=Math.max(now,r.last)
 return Math.floor(seconds*rules.offlineRate+1e-8)
}


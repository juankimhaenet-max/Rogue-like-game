// Fixed 60 Hz runs from entry through the end of combat. No stat edits or invincibility.
// SAMPLES=24 CASES=0-1,0-10,4-10 GROUPS=normal,skip,ten node boss-lab.mjs
// uneven: follow every other optional route, react to three of four weak points,
// steer less frequently, and take 0.56–0.86 s to respond. A policy, not human telemetry.
import {readFileSync} from 'node:fs'
import {m,play} from './balance-lab.mjs'
import {sample} from './chapter-lab.mjs'
import {player} from './mixed-drafts.mjs'
const config=JSON.parse(readFileSync(new URL('./src/data/sortieBoss.json',import.meta.url),'utf8'))
const builds=['flex','random','explore','combo','rare','survive']
const cases=(process.env.CASES||'0-1,0-5,0-10,1-10,2-10,3-10,4-10').split(',')
const sets=(process.env.GROUPS||'normal').split(',')
const reps=Number(process.env.SAMPLES||54)
const offset=Number(process.env.OFFSET||0)
const delay=Number(process.env.REACTION||.38)
for(const key of cases){
 const [d,n]=key.split('-').map(Number),ch=n-1
 for(const group of sets){
  for(let i=offset;i<offset+(reps===54&&!d?36:reps);i++){
   // Cross pilots with all six policies and all three movements. Seed blocks
   // give each pilot the same number of attempts with each input style.
   const pilots=d?3:ch<5?1:2
   const round=Math.floor(i/builds.length),hero=round%pilots
   const style=builds[i%builds.length],move=['touch','casual','orbit'][(i+hero+Math.floor(round/pilots))%3]
   const controller=player(m,style,i+42,move),walk=controller.stick
   const level=group==='bare'?0:config.recommend[d][ch]
   const spawn=()=>{
    const s=sample(m,d,ch,30,i,'both',hero,level)
    if(group==='ten'||group==='sixty'){
     let seed=Math.imul(i+986,0x6d2b79f5)>>>0
     for(let j=0;j<(group==='ten'?10:60);j++){
      const id=m.rollRelic((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
      s.vault[id].copies=Math.min(55,s.vault[id].copies+1)
     }
    }
    return s
   }
   let field,turn=-1,last,goal,turns=0
   const names=new Set(),first=[]
   controller.stick=(g,x,y)=>{
    field=g
    const normal=walk(g,x,y)
    if(!g.duel){
     const r=g.power.route
     if(r&&(group==='route'||group==='uneven'&&(i+r.slot)%2===0)&&g.t>=r.start+delay){
      const aim=r.returning?r.center:r.slot%2?r.shield:r.attack
      return [aim.x-g.x,aim.y-g.y]
     }
     return normal
    }
    const cast=g.boss?.guardian?.cast
    if(cast){if(!names.has(cast.skill.id))first.push(cast.skill.id);names.add(cast.skill.id)}
    if(group==='skip')return normal
    const task=g.duel?.task
    const uneven=group==='uneven'
    const seq=g.duel?g.duel.clears+g.duel.misses:0
    const reaction=uneven?.56+((i*5+seq*3)%7)*.05:delay
    if(task&&(!uneven||(i+seq)%4!==0)&&g.t>=task.started+reaction){
     // React only to the visible target and countdown. Do not inspect future hit boxes.
     if(g.t>=turn||task!==last){
      turn=g.t+(uneven?.24:.12);last=task;turns++
      const target=task.marker
      goal=target?{x:target.x,y:target.y}:null
     }
     if(goal){
      const dx=goal.x-g.x,dy=goal.y-g.y
      return dx*dx+dy*dy<13*13?[0,0]:[dx,dy]
     }
    }
    if(g.power.finish)return [g.power.finish.x-g.x,g.power.finish.y-g.y]
    return normal
   }
   const r=play(hero,0,i,spawn,controller),duel=field.duel
   const record={key,i,group,hero,style,move,lv:level,win:r.won,at:r.reachedBoss,seconds:duel?Math.round((r.t-duel.started)*10)/10:null,timeout:r.expired,entry:r.bossEntry,remaining:r.remaining,hp:r.hp,hits:r.bossHits,hpAt60:r.hpAt60,casts:r.casts,openings:r.openings,full:r.maxAtBoss===3,finish:r.finish,cuts:r.cuts,routes:r.routes,boost:r.boost,skills:names.size,extra:first[1],breaks:duel?.clears||0,misses:duel?.misses||0,lastBreak:!!duel?.lastBreak,turns}
   console.log(JSON.stringify(record))
  }
 }
}

import type {Bot,Game} from '../game'
import {commonFor,commonIndex} from './sharedSkills'
import {commonScore} from './sharedCombat'
import {allCombos,evolution as form,commonBranch,sharedFusions} from './arsenal'
import {Score,bearing,shift,dist,turn,type Motif,type Point} from './spells'

// Card fusions retain the event that makes each pair work (a kill, a crit,
// a volley, a dodge…). Only that event can play the new skill. Its secondary
// hits cannot trigger another fusion. Cooldowns keep chain reactions bounded.
export const fusionDelay=[.68,.55,1,.39,.98,.62,1,1,.75,.52,.76,.73,1,.77,1,.64,.32,.62,.45,.85,.49,1,.68,1,.65,1,.48,...sharedFusions.map(()=>.5)]
const symbols:Motif[]=['flame','arc','thorn','blade','heart','arc','key','blade','frost','blade','thorn','disc','heart','arc','arc',
 'key','key','ink','ink','note','note','arc','thorn','heart','heart','blade','frost']

export function compileFusion(g:Game,id:number,at:Point,power:number,source:Point=g){
 const recipe=allCombos[id]
 if(commonFor(recipe.a))return commonScore(g,commonIndex(recipe.a),at,power,3,commonBranch(id))
 const s=new Score(g.t,-1,recipe.flash,recipe.name,power,symbols[id],id)
 const a=bearing(source,at),d=Math.sqrt(dist(source,at))
 const radial=(n:number,fn:(angle:number,i:number)=>void)=>{
  for(let i=0;i<n;i++)fn(a+i*turn/n,i)
 }
 const targets=(n:number,range:number)=>g.enemies
  .filter(e=>e.hp>0&&g.canHit(e)&&dist(e,at)<range**2&&dist(e,at)>25)
  .sort((x,y)=>dist(x,at)-dist(y,at)).slice(0,n)
 switch(id){
  case 0: // Burning kills leave a three-lobed firebreak.
   s.pop(at,72)
   radial(3,(b,i)=>s.pop(shift(at,b,88),83,.07+i*.064))
   break
  case 1:
   s.link(shift(at,-Math.PI/2,186),at,21)
   radial(3,b=>s.fly(at,b,149,37,.07,.16))
   break
  case 2:
   radial(3,(b,i)=>s.wheel(at,b,62,41,turn,.06*i,.89))
   break
  case 3:
   s.ray(source,a,d+181,19)
   s.ray(at,a+Math.PI,148,14,.105)
   break
  case 4:
   s.fly(at,a+Math.PI,d,34,0,.24)
   s.wave(g,101,.23)
   break
  case 5:{
   const group=targets(3,162)
   s.link(source,at,16)
   group.forEach((e,i)=>s.link(at,e,18,.04+i*.036))
   if(!group.length)s.pop(at,52,.09)
   break
  }
  case 6:
   for(let i=-2;i<=2;i++)s.fly(g,a+i*.27,344,23,Math.abs(i)*.06,.31)
   break
  case 7:
   s.wave(g,294,0,.28)
   radial(6,b=>s.fly(g,b,226,24,.11,.22))
   break
  case 8:
   s.pull(at,106,0,.15)
   s.wave(at,157,.15,.21)
   break
  case 9:
   for(const side of [-1,1]){
    const b=a+side*.78
    s.ray(shift(at,b,-111),b,222,22,side>0?.08:0)
   }
   break
  case 10:{
   const marked=targets(4,167)
   s.pop(at,76)
   marked.forEach((e,i)=>s.link(at,e,14,i*.047))
   break
  }
  case 11:
   radial(2,b=>s.wheel(g,b,182,44,-Math.PI,0,.57))
   break
  case 12:
   s.wave(g,157);s.wave(g,98,.27)
   break
  case 13:{
   let prev=at
   s.link(source,at,16)
   targets(4,228).forEach((e,i)=>{s.link(prev,e,17,.04+i*.056);prev=e})
   s.link(prev,g,18,.31)
   break
  }
  case 14:
   radial(8,b=>s.ray(g,b,389,25))
   s.wave(g,223,.14,.31)
   break
  case form.eject:
   s.ray(at,a,164,34);s.pop(shift(at,a,142),78,.16)
   break
  case form.macro:
   // Three flying Enter keys snap back into the keyboard on the fourth beat.
   for(const side of [-.36,0,.36])s.fly(shift(g,a+side,213),a+side+Math.PI,213,22,.29,.19)
   break
  case form.hotInk:
   s.pop(at,73)
   for(const side of [-1,1])s.fly(at,a+side*1.57,129,22,.05,.19)
   break
  case form.prism:
   for(const side of [-.42,0,.42])s.pop(shift(g,a+side,Math.max(68,d)),55,.17+Math.abs(side)*.18)
   break
  case form.freeze:
   s.wave(at,149,0,.21);s.pull(at,95,.22,.19)
   break
  case form.encore:
   radial(2,b=>s.wheel(at,b,62,39,Math.PI,.16,.32))
   break
  case form.probe:
   s.link(shift(at,-1.46,198),at,28)
   for(const side of [-1,1])s.ray(at,a+side*1.25,126,21,.105)
   break
  case form.shred:
   s.pop(at,86)
   radial(5,b=>s.fly(at,b,127,21,.08,.18))
   break
  case form.backup:
   s.wave(g,188);s.sweep(g,a,159,turn,.09,.38)
   break
  case form.juice:
   s.fly(at,a+Math.PI,d,22,0,.29)
   s.wheel(g,a,90,32,turn,.21,.48)
   break
  case form.sprint:{
   const dir=Math.atan2(g.moveY,g.moveX)
   for(const side of [-1,1])s.fly(shift(g,dir+side*1.57,38),dir,197,34,0,.31)
   break
  }
  case form.frost:
   s.pop(at,83)
   for(let i=-2;i<=2;i++)s.fly(at,a+i*.59,138,19,.09,.23)
   break
 }
 return s
}

export function fuseContact(g:Game,e:Bot,id:number,first:boolean){
 const spec=commonFor(allCombos[id]?.a)
 const cold=spec?.stat==='frostcache'||id===form.popupLink||id===form.timestopAlt
 const time=spec?.stat==='timestop'||id===form.hotpatchLink
 if(id===0||id===form.hotInk||id===8||spec?.stat==='pixelsky'||id===form.bitmineAlt)e.burn=Math.max(e.burn,g.t+2)
 if(id===2||id===10||id===form.shred)e.venom=Math.max(e.venom,g.t+3)
 if(id===1||id===form.frost||cold||id===form.freeze)e.cold=Math.max(e.cold,g.t+1.3)
 if(e.id<8&&(time||cold||id===1||id===form.frost||id===form.freeze)){
  e.stop=Math.max(e.stop,g.t+(time?1:cold?.65:id===form.freeze?.42:.22))
 }
 if(id===9)e.cut=Math.max(e.cut,g.t+2)
 if(id===7&&first&&e.id<8){
  const dir=bearing(g,e)
  e.x+=Math.cos(dir)*42;e.y+=Math.sin(dir)*42
 }
}

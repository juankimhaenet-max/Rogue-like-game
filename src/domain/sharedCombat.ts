import type {Bot,Game} from '../game'
import {commonSkills,commonStrength,commonCard,commonInterval,sharedBenefit} from './sharedSkills'
import {commonRecipe} from './arsenal'
import {Score,bearing,dist,shift,turn,type Point,type Motif} from './spells'
import {alternatePattern,linkedPattern} from './sharedVariants'

const motifs:Motif[]=['flame','disc','frost','heart','arc','blade','key','disc','void','rocket','drone','blade','note','frost','void','flame']
// The book and manual combat play the same pattern. No game state is required
// by the preview. Ordinary levels are branch -1. Fusions are 0, 1 or 2.
export function commonScore(g:Game,k:number,at:Point,damage:number,rank:number,branch:number){
 const nearby=k===4&&branch<1?g.enemies.filter(e=>e.hp>0&&g.canHit(e)):[]
 return commonPattern(g,k,at,damage,rank,branch,nearby)
}
export function commonPattern(g:Point&{t:number},k:number,at:Point,damage:number,rank:number,branch:number,nearby:Point[]){
 const spec=commonSkills[k],a=bearing(g,at),d=Math.sqrt(dist(g,at)),side=a+turn/4
 const s=new Score(g.t,-1,spec.flash,spec.stat,damage,motifs[k],commonRecipe(k,Math.max(0,branch)))
 s.skillLevel=rank
 s.branch=branch
 if(branch===1)return alternatePattern(s,g,at)
 if(branch===2)return linkedPattern(s,g,at)
 const scale=.72+rank*.14,evolved=branch===0
 switch(spec.stat){
  case 'popup':
   s.pop(at,83*scale)
   if(evolved){
    for(const i of [-1,1])s.pop(shift(at,side,i*93),82*scale,.21+.07*i)
    s.wave(at,162,.26,.27,.61)
   }
   break
  case 'mirrorguard':
   s.wave(g,Math.min(168,Math.max(d+26,118*scale)),0,.25)
   if(evolved){
    s.wave(g,Math.min(216,Math.max(d+62,164*scale)),.23)
    s.wheel(g,a,91,27,turn,0,.48)
   }
   break
  case 'frostcache':
   s.pop(at,85*scale)
   if(evolved){
    for(let i=0;i<6;i++)s.fly(at,a+i*turn/6,149,21,0,.22)
    s.pop(at,119,.27)
   }
   break
  case 'hotpatch':{
   const r=Math.min(490,d+68)
   for(const angle of evolved?[a-.48,a,a+.48]:[a]){
    s.fly(g,angle,r,22*scale,0,.28)
    if(evolved)s.fly(shift(g,angle,r),angle+Math.PI,r,24,.27,.27)
   }
   break
  }
  case 'sparkjump':{
   const targets=nearby.filter(e=>dist(at,e)>16&&dist(at,e)<231**2)
    .sort((x,y)=>dist(at,x)-dist(at,y)).slice(0,evolved?5:2)
   s.link(g,at,17*scale)
   let last=at,t=.04
   for(const e of targets){s.link(last,e,21*scale,t);t+=.055;last=e}
   if(evolved){
    s.link(last,targets.length?at:shift(at,side,94),24,t)
    s.wave(at,132,t)
   }
   s.pop(at,evolved?70:38,t+.08,.76)
   break
  }
  case 'sunray':
   if(evolved)for(const i of [-1,1])s.link(shift(g,side,i*75),at,20*scale)
   s.ray(g,a,d+165,24*scale,evolved?.125:0)
   if(evolved)s.ray(shift(at,side,-187),side,374,24,.27)
   break
  case 'cursorbolt':
   s.fly(g,a,d+108,20*scale,0,.21)
   if(evolved){s.pop(at,58,.18);s.pop(at,102,.34)}
   break
  case 'returnkey':
   for(const i of evolved?[-1,0,1]:[0]){
    const theta=a+i*.35,r=d+79
    s.fly(g,theta,r,21*scale,0,.27)
    s.fly(shift(g,theta,r),theta+Math.PI,r,22*scale,.27,.27)
   }
   break
  case 'zipwell':
   s.pull(at,(evolved?158:103)*scale,0,.38)
   if(evolved){s.wheel(at,a,84,20,turn*1.25,.02,.4);s.wave(at,194,.34,.25)}
   break
  case 'bitmine':
   s.pop(at,69*scale,.055)
   for(const i of evolved?[-2,-1,1,2]:[1])
    s.pop(shift(at,evolved?side:a,evolved?i*73:-51),66*scale,.12+.075*Math.abs(i)+.023*i)
   break
  case 'shadowcopy':
   for(const i of evolved?[-2,-1,1,2]:[-1,1]){
    const from=shift(g,side,i*64)
    s.ray(from,bearing(from,at),Math.sqrt(dist(from,at))+88,18*scale,(i+2)*.055)
   }
   break
  case 'prismbeam':
   s.link(g,at,22*scale)
   for(const i of evolved?[-2,-1,0,1,2]:[-1,1])
    s.ray(at,a+i*(evolved?.42:.33),evolved?215:147,14*scale,.12)
   break
  case 'bassquake':
   s.wave(g,132*scale,0,.24)
   s.wave(at,114*scale,.09,.25)
   if(evolved){s.wave(g,205,.19,.29);s.wave(at,190,.26,.27);s.pop(at,78,.35)}
   break
  case 'timestop':
   s.pop(at,101*scale)
   if(evolved){
    for(let i=0;i<6;i++){
     const angle=a+turn*i/6
     s.fly(shift(at,angle,157),angle+Math.PI,171,22,.047*i,.2)
    }
   }else s.sweep(at,a,89*scale,Math.PI,.04,.29)
   break
  case 'portalgate':
   for(let i=0;i<(evolved?4:2);i++){
    const angle=a+turn*i/(evolved?4:2)
    const gate=shift(at,angle,133)
    s.fly(gate,angle+Math.PI,266,28*scale,.061*i,.2)
   }
   break
  case 'pixelsky':
   for(let i=0;i<(evolved?3:1);i++){
    const hit=evolved?shift(at,a+i*turn/3,56):at
    s.fly(shift(hit,-1.31,181),Math.PI-1.31,181,23,.12*i,.18)
    s.pop(hit,91*scale,.12*i+.18)
   }
   break
 }
 return s
}

export class FieldSupport{
 private next=commonSkills.map(()=>0)
 private last=commonSkills.map(()=>-1)
 private seen=commonSkills.map(()=>0)
 update(g:Game,first:Bot){
  if(!g.manual||g.practice||!g.canHit(first)||first.hp<=0)return
  const build=g.circuit
  for(let k=0;k<commonSkills.length;k++){
   const rank=build.rank[commonCard(k)]
   if(!rank||this.next[k]>g.t)continue
   // Play a newly completed route first, then rotate. More routes save time
   // without firing three screen-filling patterns on the same simulation tick.
   const available=[0,1,2].filter(b=>build.evo.has(commonRecipe(k,b)))
   const fresh=available.find(b=>!(this.seen[k]&(1<<b)))
   const branch=fresh??available.find(b=>b>this.last[k])??available[0]??-1
   this.last[k]=branch
   if(branch>=0)this.seen[k]|=1<<branch
   const benefit=g.max*sharedBenefit(k,rank)/100
   if(k===1){
    build.protect(benefit,true)
    if(branch===0)g.hostile=g.hostile.filter(bullet=>dist(bullet,g)>145**2)
    if(branch===2)build.heal(g.max*.022)
   }
   if(k===3&&g.hp>0)build.heal(benefit*(branch===2?1.85:branch>=0?1.5:1))
   if(k===12&&branch===2)build.protect(g.max*.05,true)
   const power=commonStrength(k,rank)*(branch<0?1:branch===0?1.3:1.45)
   g.links.pulses.push(...commonScore(g,k,first,power,rank,branch).parts)
   this.next[k]=g.t+commonInterval(k,rank,available.length)
  }
 }
}

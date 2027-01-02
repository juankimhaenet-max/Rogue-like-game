import type {Bot,Game} from '../game'
import {compilePair} from './activeFusions'
import {branches,isWeapon,items,recipeFor,routeIngredient,routeKey,type Route} from './arsenal'
import {chestTier} from './hunt'
import {compileWeapon,type Point,type Pulse} from './spells'
import {playPart} from './spellHits'
import {compileFusion,fusionDelay} from './fusions'
import {evolvedPower} from '../data/fieldBalance.json'

export type Bloom=Point&{weapon:number,passive:number,born:number,kind:'evolve'|'switch'|'combo'|'max'|'level'}

// A chest unlocks one weapon permanently for this run. Passives are lenses,
// not ingredients. Swapping them never consumes a second chest or resets a CD.
export class Resonance{
 cores=0
 readonly selected=new Map<number,number>()
 readonly lenses=new Map<number,number>()
 readonly pulses:Pulse[]=[]
 readonly procs:(Point&{element:number,tier:number,r:number,at:number})[]=[]
 private procTime=Array(6).fill(-1)
 readonly blooms:Bloom[]=[]
 private fusionAt=fusionDelay.map(()=>0)
 revision=0
 reset(){
  this.fusionAt.fill(0)
  this.procs.length=this.pulses.length=this.blooms.length=0
  this.procTime.fill(-1)
 }
 route(g:Game,id:number):Route{
  const first=recipeFor(id,this.selected.get(id))!
  if(g.evolutions.has(id)||this.selected.has(id)||g.levels[first.passive+6])return first
  const passive=branches[id].find(r=>g.levels[routeIngredient(r)])
  if(passive)return passive
  const partner=[g.hero,...g.activeSkills].find(i=>i!==id&&g.levels[i])
  return partner===undefined?first:recipeFor(id,partner+6)??first
 }
 color(g:Game,id:number){
  return this.lenses.get(id)??this.route(g,id).passive
 }
 select(g:Game,id:number,key:number,lens=-1){
  const route=recipeFor(id,key)
  if(!g.manual||!isWeapon(id)||!g.levels[id]||!route||!g.levels[routeIngredient(route)])return false
  if(id<3&&id!==g.hero||route.partner!==undefined&&route.partner<3&&route.partner!==g.hero)return false
  if(lens!==-1&&(key<6||!Number.isInteger(lens)||lens<0||lens>=6||!g.levels[lens+6]))return false
  if(g.evolutions.has(id)&&routeKey(this.route(g,id))===key&&(this.lenses.get(id)??-1)===lens)return false
  this.selected.set(id,key)
  if(lens>=0)this.lenses.set(id,lens)
  else this.lenses.delete(id)
  this.revision++
  if(g.evolutions.has(id)){
   this.bloom(g,id,this.color(g,id),'switch')
   g.sound(760);g.msg('진화 전환 · '+route.name)
  }else this.resolve(g,id)
  return true
 }
 open(g:Game,tier:number){
  if(!g.manual||tier<chestTier||this.cores+g.evolutions.size>=3)return false
  this.cores++
  if(!this.resolve(g))g.msg('코어 보관 · Lv.3 무기와 다른 무기 또는 패시브 필요')
  return true
 }
 resolve(g:Game,priority=g.hero){
  if(!this.cores||!g.manual)return false
  let unlocked=false
  for(const id of new Set([priority,g.hero,...g.activeSkills])){
   if(!this.cores||!isWeapon(id)||g.evolutions.has(id)||g.levels[id]<items[id].max)continue
   const route=this.route(g,id)
   if(!g.levels[routeIngredient(route)])continue
   this.cores--;this.revision++;unlocked=true
   this.selected.set(id,routeKey(route));g.evolutions.add(id)
   this.bloom(g,id,this.color(g,id),'evolve')
   g.msg('진화 완료 · '+route.name);g.sound(990)
   g.ring(g,6,0xffdf76,.8)
  }
  return unlocked
 }
 bloom(g:Game,id:number,passive:number,kind:Bloom['kind']){
  if(!g.manual)return
  if(this.blooms.length>=5)this.blooms.shift()
  this.blooms.push({x:g.x,y:g.y,weapon:id,passive,born:g.t,kind})
 }
 // Keep card effects separate from gameplay hits. Higher tiers add layers,
 // with an independent limiter per element even in a chain reaction.
 proc(g:Game,p:Point,element:number,tier:number,r=94){
  if(!g.manual||!tier)return
  if(this.procTime[element]>g.t){
   // An evolved hit wins when its own base card fired in the same volley.
   // Upgrade the existing visual instead of stacking another burst.
   for(let i=this.procs.length-1;i>=0;i--){
    const fx=this.procs[i]
    if(fx.element!==element)continue
    if(tier>fx.tier){
     Object.assign(fx,{x:p.x,y:p.y,tier,r,at:g.t})
     this.procTime[element]=g.t+.31
    }
    return
   }
   return
  }
  if(this.procs.length>=9)return
  this.procTime[element]=g.t+.31
  this.procs.push({x:p.x,y:p.y,element,tier,r,at:g.t})
 }
 // Replace the weapon's regular firing path. The source cooldown, aim and
 // character modifiers still belong to the weapon. A live volley is immutable
 // when the player changes their chosen passive in the pause menu.
 cast(g:Game,id:number,target:Point,damage:number,anchor?:Bot){
  const route=this.route(g,id)
  if(route.partner!==undefined){
   const lens=this.lenses.get(id)??-1
   const rank=g.levels[route.partner]
   const bonus=1+(rank-1)*.05+(lens<0?0:g.levels[6+lens]*.025)
   const power=damage*(evolvedPower[id]+.12)*bonus
   this.pulses.push(...compilePair(g,route,target,power,lens).parts)
   return
  }
  const rank=Math.max(1,g.levels[6+route.passive])
  const multiplier=evolvedPower[id]+route.power*.25
  const cast=compileWeapon(g,route,target,damage*multiplier*(1+(rank-1)*.06),anchor)
  this.pulses.push(...cast.parts)
 }
 fuse(g:Game,id:number,target:Point,power:number,from:Point=g){
  if(!g.manual||!g.circuit.evo.has(id))return false
  if(g.t<this.fusionAt[id])return true
  this.fusionAt[id]=g.t+fusionDelay[id]
  const skill=compileFusion(g,id,target,power,from)
  for(const p of skill.parts){
   // Instant contact must precede the death pass that can trigger this effect.
   if(p.born===g.t&&!p.travel)playPart(g,p)
   this.pulses.push(p)
  }
  return true
 }
 advance(g:Game){
  for(let i=this.blooms.length-1;i>=0;i--)if(g.t-this.blooms[i].born>1.2)this.blooms.splice(i,1)
  for(let i=this.procs.length-1;i>=0;i--)if(g.t-this.procs[i].at>.49)this.procs.splice(i,1)
  for(let i=0;i<this.pulses.length;){
   const p=this.pulses[i]
   if(g.t>=p.born)playPart(g,p)
   if(g.t-p.born>=p.life)this.pulses.splice(i,1)
   else i++
  }
 }
}

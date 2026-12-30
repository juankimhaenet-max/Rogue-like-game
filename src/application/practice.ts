import {Bot,Game} from '../game'
import {initial,type Profile} from '../meta'
import {PowerRelay} from '../domain/powerGrid'
import {allCombos,evolution,fieldSkills,skillOffset} from '../domain/arsenal'
import {firstPracticeGold} from '../domain/training'

export const practiceRecipe=evolution.eject
const combo=allCombos[practiceRecipe]
export const practiceCard=combo.b+skillOffset
export type LessonStep='drag'|'hit'|'gem'|'pick'|'fusion'|'plug'|'done'

// The real movement, attack, XP pickup, draft and power relay are reused.
// The drill owns an isolated profile and never calls normal sortie settlement.
export class Practice extends Game{
 override readonly practice=true
 step:LessonStep='drag'
 travelled=0
 since=0
 constructor(sound:(frequency:number)=>void){
  const player=initial()
  // Long practice sessions must not trigger timed discoveries.
  player.known=fieldSkills.map(d=>d.id)
  super(player.up,sound,0,0,player)
  this.god=true
  this.lv=2;this.nextLevelAt=0
  this.circuit.rolls=0
  this.circuit.take(combo.a,true)
  this.circuit.take(combo.a,true)
 }
 override get timeLimit(){return Infinity}
 private enter(step:LessonStep){this.step=step;this.since=this.t}
 get progress(){
  if(this.step==='drag')return Math.min(1,this.travelled/64)
  if(this.step==='plug')return this.relay?.fraction??0
  if(this.step==='gem'||this.step==='hit'){
   const target=this.focus
   return target?Math.max(0,1-Math.hypot(this.x-target.x,this.y-target.y)/210):0
  }
  return 1
 }
 get focus(){
  return this.step==='plug'?this.relay:this.step==='hit'?this.enemies[0]:this.step==='gem'?this.drops[0]:undefined
 }
 override wave(){
  if(this.step!=='drag'||this.travelled<64)return
  this.enter('hit')
  const bot=new Bot(0,0)
  bot.x=this.x+105;bot.y=this.y-120;bot.hp=bot.max=44
  this.enemies.push(bot)
 }
 override dropKit(){}
 override dropGem(){
  this.enter('gem')
  // Leave one gem just beyond passive attraction to teach steering.
  this.drops.push({x:this.x,y:this.y-175,value:this.need,chest:-1})
 }
 override reward(){
  this.enter('pick')
  this.choices=[practiceCard,skillOffset,skillOffset+4]
 }
 override choose(id:number){
  if(this.step!=='pick'||id!==practiceCard)return
  super.choose(id)
  this.enter('fusion')
 }
 override updateRelay(dt:number){
  if(this.step==='fusion'&&this.t-this.since>=1.65){
   this.enter('plug')
   this.relay=new PowerRelay(0,0,this,1,{times:[this.t],duration:Infinity})
   this.sound(595)
  }
  if(this.relay&&this.relay.update(this.t,this,dt)==='complete'){
   this.discharge={x:this.relay.x,y:this.relay.y,born:this.t,color:0xffbc4b}
   this.ring(this.relay,5,0xffb443,.7)
   this.relay=undefined;this.relayCount=1
   this.enter('done')
  }
 }
 override tick(dt:number,dx:number,dy:number){
  const target=this.focus
  const x=this.x,y=this.y
  super.tick(dt,dx,dy)
  // Keep a missed objective reachable on a phone. Constrain the resulting
  // position, since Game normalizes input and a tangent can still drift.
  if(target&&this.focus===target){
   const a=this.x-target.x,b=this.y-target.y,r=Math.hypot(a,b)
   if(r>265){
    this.x=target.x+265*a/r
    this.y=target.y+265*b/r
   }
  }
  if(this.step==='drag')this.travelled+=Math.hypot(this.x-x,this.y-y)
 }
}
export function finishPractice(s:Profile,g:Practice,commit:()=>boolean|undefined){
 if(g.step!=='done'||s.lesson==='done')return 0
 const before=s.lesson
 s.lesson='done';s.gold+=firstPracticeGold
 if(commit())return firstPracticeGold
 s.lesson=before;s.gold-=firstPracticeGold
 return -1
}

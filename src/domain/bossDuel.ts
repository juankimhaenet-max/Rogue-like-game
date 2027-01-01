import chapters from '../data/bossDuels.json'
import {duel as config} from '../data/sortieBoss.json'
import {SURVIVAL_SECONDS} from '../run'
import type {Position} from './bossSkills'

export {chapters as breakChapters}
const near=(a:Position,b:Position,r:number)=>Math.hypot(a.x-b.x,a.y-b.y)<=r
const copy=({x,y}:Position)=>({x,y})
export type BreakOutcome='clear'|'miss'
export type NodeKind='goal'|'decoy'|'next'|'spent'|'danger'
export type CircuitNode=Position&{kind:NodeKind,order:number}

// Coordinates are fixed to the arena at the cue. The handles, tide and satellite
// advance on the combat clock only. Practice and live play use the same object.
export class BreakTask{
 readonly rule:typeof chapters[number]
 readonly center:Position
 readonly path:Position[]=[]
 readonly radius:number
 readonly until:number
 private deadline:number
 private last:Position
 private readonly sign:number
 step=0
 hold=0
 constructor(readonly chapter:number,readonly started:number,p:Position,attempt=0){
  this.rule=chapters[chapter]
  this.center=this.last=copy(p)
  this.until=this.deadline=started+this.rule.seconds
  this.sign=attempt%2===0?1:-1
  this.radius=[42,51,45,58,40,47,44,44,41,41][chapter]
  const at=(x:number,y:number)=>({x:p.x+x*this.sign,y:p.y+y})
  switch(this.rule.id){
   case 'fuse':this.path=[at(105,-78),at(-74,-128)];break
   case 'rail':this.path=[at(-154,-105)];break
   case 'decoy':this.path=[at(105,60),at(-60,-68)];break
   case 'tide':this.path=[at(122,-54)];break
   case 'chip':this.path=[at(-95,-75),at(86,-115),at(69,82)];break
   case 'heat':this.path=[at(-121,66),at(117,-65)];break
   case 'ghost':this.path=[at(86,-113)];break
   case 'orbit':this.path=[at(139,0)];break
   case 'mirror':this.path=[at(-118,-74),at(62,126)];break
   case 'crown':this.path=[at(-127,64),at(124,64),at(0,-103)];break
   default:throw Error('Unknown break mechanic '+this.rule.id)
  }
 }
 get marker(){return this.path[this.step]}
 get holdTime(){
  switch(this.rule.id){
   case 'rail':return .65
   case 'tide':return 1.1
   case 'ghost':return .82
   case 'crown':return this.step===2?.68:0
   default:return 0
  }
 }
 get leftAt(){return Math.min(this.deadline,this.until)}
 get hint(){
  if(this.rule.id==='heat')return this.step?'열이 식기 전에 냉각기로!':'청록색 표식에서 열 받기'
  if(this.rule.id==='decoy')return this.step?'폭발 전에 옆 표식으로!':'조준판을 밟아 유도하기'
  if(this.rule.id==='crown')return this.step===2?'중앙 키 위에서 잠시 대기':'양쪽 보석을 차례로 밟기'
  if(this.rule.id==='ghost'&&this.hold>0)return '손을 떼고 잠깐 기다리기'
  return this.rule.hint
 }
 get nodes():CircuitNode[]{
  const id=this.rule.id
  const nodes=this.path.map(({x,y},i):CircuitNode=>({x,y,order:i+1,kind:i===this.step?'goal':i>this.step?'next':id==='decoy'?'danger':'spent'}))
  if(id==='mirror'||id==='ghost'){
   const {x,y}=this.marker,c=this.center
   nodes.push({x:c.x*2-x,y,kind:'decoy',order:0})
   if(id==='ghost')nodes.push({x:c.x,y:c.y+120,kind:'decoy',order:0})
  }
  return nodes
 }
 tick(t:number,p:Position,dt:number):BreakOutcome|undefined{
  if(t>=this.leftAt)return 'miss'
  const age=t-this.started,c=this.center,q=this.marker,id=this.rule.id
  if(id==='rail')q.x=c.x-this.sign*154*Math.cos(age*1.02)
  if(id==='tide'){q.x=c.x+this.sign*122*Math.cos(age*.82);q.y=c.y-54+72*Math.sin(age*1.5)}
  if(id==='orbit'){q.x=c.x+this.sign*139*Math.cos(age*.94);q.y=c.y+139*Math.sin(age*.94)}
  const still=near(p,this.last,.3)
  this.last=copy(p)
  if(!near(p,q,this.radius)||(id==='ghost'&&!still)){this.hold=0;return}
  this.hold+=dt
  if(this.hold<this.holdTime)return
  if(this.step===this.path.length-1)return 'clear'
  this.step++;this.hold=0
  if(id==='heat')this.deadline=t+2.5
  if(id==='decoy')this.deadline=t+2.08
 }
}

// Preserve each previous tier's attacks. Introduce the new pattern on
// the second cast, before a fast clear can skip the final phase.
const rotation=[
 [0,1,2,0,1,2],
 [3,1,2,0,3,2],
 [2,3,1,3,0,2]
]
function score(difficulty:number){
 if(!difficulty)return rotation
 const newest=3+difficulty
 const extra=Array.from({length:difficulty-1},(_,i)=>i+4)
 return [
  [0,newest,1,...extra.slice(0,1),2,...extra.slice(1),3],
  [3,...extra.slice(1),1,newest,2,...extra.slice(0,1),0],
  [newest,2,...extra.slice(0,1),3,1,...extra.slice(1),0]
 ]
}
export class BossDuel{
 task?:BreakTask
 phase=1
 clears=0
 misses=0
 lastBreak=false
 exposedUntil=0
 missedUntil=0
 next:number
 private startIndex=0
 private readonly sequence:number[][]
 constructor(readonly chapter:number,readonly started=SURVIVAL_SECONDS,readonly difficulty=0){
  this.sequence=score(difficulty)
  this.next=started+config.first
 }
 slot(index:number){
  const order=this.sequence[this.phase-1]
  return order[(index-this.startIndex)%order.length]
 }
 heat(t:number){return t-this.started+1e-7>=config.heatAt?config.heat:0}
 bonus(t:number){return t<this.exposedUntil?config.bonus:0}
 // When a full circuit is armed, the gold switch always has priority.
 ready(t:number,ratio:number){
  return ratio>0&&(ratio>this.fracture*2/100||!this.lastBreak&&this.clears>=config.lastBreakAfter&&this.heat(t)>0)
 }
 busy(t:number){return !!this.task||t<this.exposedUntil}
 tick(t:number,dt:number,p:Position,ratio:number,index:number,casting:boolean,finish:boolean,cuts:number){
  const phase=ratio>2/3?1:ratio>1/3?2:3
  if(phase>this.phase){this.phase=phase;this.startIndex=index}
  if(finish||ratio<=0){this.task=undefined;return}
  if(!this.task&&!casting&&t>=this.next&&this.ready(t,ratio)){
   if(ratio<=this.fracture*2/100)this.lastBreak=true
   this.task=new BreakTask(this.chapter,t,p,this.clears+this.misses)
  }
  if(!this.task)return
  const result=this.task.tick(t,p,dt)
  if(result){
   this.task=undefined
   this.next=t+config.interval
   if(result==='clear'){
    this.clears++
    this.exposedUntil=t+config.expose+(cuts>=2?config.extra:0)
   }else{
    this.misses++
    this.missedUntil=t+1.45
   }
  }
  return result
 }
 get fracture(){return config.fracture}
 get recovery(){return config.heal}
}

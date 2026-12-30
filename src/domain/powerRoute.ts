import {grid} from './powerGrid'

type Point={x:number,y:number}
export type Route='attack'|'shield'
export const routing=grid.routing
export const routeColors={attack:0xff784d,shield:0x52dfff,finish:0xffda52}
const inside=(p:Point,node:Point)=>(p.x-node.x)**2+(p.y-node.y)**2<=routing.reach**2

// Optional, strictly after the outage checkpoint. No damage, movement lock or loss of a cut.
export class PowerRoute{
 readonly center:Point
 readonly start:number
 readonly until:number
 readonly attack={x:0,y:0}
 readonly shield={x:0,y:0}
 returning=false
 angle=0
 private blockedAt=0
 private frozenUntil=0
 private pauseTime=0
 constructor(readonly slot:number,p:Point,born:number,readonly direction:number){
  this.start=born+routing.delay
  this.until=this.start+routing.seconds
  this.center={x:p.x,y:p.y}
  this.move(0)
 }
 get name(){return routing.rounds[this.slot]}
 get hint(){
  if(this.returning)return '중앙으로 돌아가 다시 도전!'
  return ['칼날 또는 방패를 밟으세요','움직이는 칼날 또는 방패를 잡으세요','붉은 벽을 피해 빛나는 문으로!'][this.slot]
 }
 private move(age:number){
  const {x,y}=this.center
  this.angle=this.slot===2?this.direction*age*.53:0
  const dx=Math.cos(this.angle)*routing.orbit,dy=this.slot===1?this.direction*Math.sin(age*1.5)*86:Math.sin(this.angle)*routing.orbit
  this.attack.x=x-dx;this.attack.y=y-dy
  this.shield.x=x+dx;this.shield.y=y+dy
 }
 update(t:number,p:Point):Route|'expired'|'blocked'|'retry'|undefined{
  if(t>=this.until)return 'expired'
  // Let the player finish dragging off the original switch before fixing the origin.
  if(t<this.start){
   this.center.x=p.x;this.center.y=p.y
   this.move(0)
   return
  }
  if(this.returning){
   if(inside(p,this.center)){
    this.returning=false
    // Keep both exits still for a beat so the return trip is also time to aim.
    this.frozenUntil=t+.6
    this.pauseTime+=this.frozenUntil-this.blockedAt
    return 'retry'
   }
   return
  }
  if(t>=this.frozenUntil)this.move(t-this.start-this.pauseTime)
  if(inside(p,this.attack))return 'attack'
  if(inside(p,this.shield))return 'shield'
  if(this.slot===2&&(p.x-this.center.x)**2+(p.y-this.center.y)**2>=routing.orbit**2){
   this.returning=true;this.blockedAt=Math.max(t,this.frozenUntil)
   return 'blocked'
  }
 }
}

export class RunPower{
 route?:PowerRoute
 attack=0
 shield=0
 finish?:Point
 fired=false
 last?:Route
 noticeUntil=0
 get count(){return this.attack+this.shield}
 get armed(){return this.count===grid.times.length}
 get boost(){return this.attack*routing.attack}
 get guard(){return this.shield*routing.shield}
 get label(){return [this.boost?'보스 피해 +'+this.boost+'%':'',this.guard?'보호막 '+this.guard+'%':''].filter(Boolean).join(' · ')}
 // One chance per completed station, including when using the practice clock.
 open(slot:number,p:Point,t:number,direction:number){
  this.route=new PowerRoute(slot,p,t,direction)
  this.last=undefined
  this.noticeUntil=0
 }
 advance(t:number,p:Point){
  const result=this.route?.update(t,p)
  if(!result||result==='blocked'||result==='retry')return result
  this.route=undefined
  this.noticeUntil=t+2.3
  if(result!=='expired'){this[result]++;this.last=result}
  return result
 }
 checkFinish(p:Point,boss?:Point&{id:number,hp:number,max:number}){
  if(this.fired||!this.armed||boss?.id!==10||boss.hp<=0||boss.hp>boss.max*routing.finish/100){
   this.finish=undefined
   return false
  }
  if(!this.finish){
   const a=Math.atan2(p.y-boss.y,p.x-boss.x)
   this.finish={x:p.x+Math.cos(a)*routing.orbit,y:p.y+Math.sin(a)*routing.orbit}
  }
  if(!inside(p,this.finish))return false
  this.finish=undefined
  this.fired=true
  return true
 }
}

import grid from '../data/powerGrid.json'
export {grid}
type Point={x:number,y:number}
type State='open'|'done'|'locked'|'fake'
export type Terminal=Point&{state:State}
const distance=(p:Point,q:Point)=>(p.x-q.x)**2+(p.y-q.y)**2

// All inputs are positions in world space. Only simulation time advances the puzzle.
export class PowerRelay{
 readonly spec:typeof grid.stations[number]
 readonly center:Point
 readonly nodes:Terminal[]=[]
 readonly start:number
 readonly until:number
 readonly sign:number
 readonly flip:number
 readonly goal:number
 focus=0
 step=0
 held=0
 elapsed=0
 falseSignal=0
 constructor(readonly chapter:number,readonly slot:number,origin:Point,stage:number,schedule:Pick<typeof grid,'times'|'duration'>=grid){
  this.spec=grid.stations[chapter]
  this.start=schedule.times[slot]
  this.until=this.start+schedule.duration
  this.sign=(stage+slot)%2===0?1:-1
  this.flip=(stage+slot*2)%3===0?-1:1
  const {kind}=this.spec
  const single=['plug','orbit','scan'].includes(kind)
  this.center={x:origin.x+this.flip*(single?125:34),y:origin.y+this.sign*(210+slot*16)}
  const add=(x:number,y:number,state:State='open')=>this.nodes.push({x:this.center.x+x*this.flip,y:this.center.y+y*this.sign,state})
  switch(kind){
   case 'rail':add(-111,-51);add(111,51,'locked');break
   case 'valve':add(-130,0);add(0,130,'locked');add(130,0,'locked');break
   case 'belt':add(0,-74);add(0,74);break
   case 'erase':
    add(0,-77)
    for(const x of [-128,0,128])add(x,74,'locked')
    break
   case 'memory':add(0,64);add(0,-94,'locked');break
   case 'mirror':
    this.focus=(stage+slot)%3
    for(let i=0;i<3;i++)add((i-1)*149,i===1?68:-46,i===this.focus?'open':'fake')
    break
   case 'crown':add(-143,0);add(143,0);add(0,0,'locked');break
   default:add(0,0)
  }
  this.goal=kind==='scan'?2:kind==='mirror'?1:this.nodes.length
  this.move(0)
 }
 get x(){return this.nodes[this.focus].x}
 get y(){return this.nodes[this.focus].y}
 get escape(){return this.spec.kind==='scan'&&this.step===1}
 get charging(){return this.spec.hold>0&&(this.spec.kind!=='crown'||this.step===2)}
 get fraction(){return this.charging?Math.min(1,this.held/this.spec.hold):0}
 get hint(){
  if(this.falseSignal>0)return '복제품! 전선이 이어진 쪽으로'
  if(this.escape)return '렌즈에 포착! 큰 원 밖으로 이동'
  if(this.step)switch(this.spec.kind){
   case 'rail':return '두 번째 스위치 밟기'
   case 'erase':return '남은 명령 '+(4-this.step)+'개 밟아 지우기'
   case 'memory':return '기억을 비석으로 데려가기'
   case 'crown':return this.step===1?'남은 회전 봉인 밟기':'왕관 안에서 1초 버티기'
  }
  return this.spec.hint
 }
 private move(age:number){
  const [a,b]=this.nodes,{x,y}=this.center
  switch(this.spec.kind){
   case 'belt':
    a.x=x+Math.sin(age*1.1)*117;b.x=2*x-a.x
    break
   case 'memory':
    if(!this.step){a.x=x+Math.sin(age*1.25)*93;a.y=y+(76+Math.cos(age*2)*31)*this.sign}
    break
   case 'orbit':
    a.x=x+Math.cos(age*1.05)*95;a.y=y+Math.sin(age*1.05)*76
    break
   case 'crown':
    a.x=x+Math.cos(age*.68)*143;a.y=y+Math.sin(age*.68)*143
    b.x=2*x-a.x;b.y=2*y-a.y
  }
 }
 private select(p:Point){
  let best=Infinity
  for(let i=0;i<this.nodes.length;i++){
   const n=this.nodes[i]
   if(n.state!=='open')continue
   const d=distance(p,n)
   if(d<best){this.focus=i;best=d}
  }
  return best
 }
 update(t:number,p:Point,dt:number){
  if(t>=this.until)return 'expired'
  if(t<this.start)return
  this.elapsed=t-this.start
  this.falseSignal=Math.max(0,this.falseSignal-dt)
  this.move(this.elapsed)
  const {kind,radius,hold}=this.spec
  const d=this.select(p)
  if(this.escape)return d>120**2?'complete':undefined
  if(d>radius**2){
   if(kind!=='orbit')this.held=0
   if(kind==='mirror'&&this.nodes.some(n=>n.state==='fake'&&distance(p,n)<radius**2))this.falseSignal=.65
   return
  }
  this.falseSignal=0
  if(this.charging){
   this.held+=dt
   if(this.held+1e-8<hold)return
  }
  if(++this.step===this.goal)return 'complete'
  if(kind!=='scan')this.nodes[this.focus].state='done'
  if(kind==='rail'||kind==='valve'||kind==='memory')this.nodes[this.step].state='open'
  if(kind==='erase'&&this.step===1)for(const node of this.nodes.slice(1))node.state='open'
  if(kind==='crown'&&this.step===2)this.nodes[2].state='open'
  this.select(p)
  return 'step'
 }
}

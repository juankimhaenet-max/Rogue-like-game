import type {PowerRelay} from '../domain/powerGrid'
import {stamp} from './arena'
import {stationArt} from './gridArt'

type Point={x:number,y:number}
type Draw=(id:number,x:number,y:number,w:number,h?:number,color?:number,angle?:number,alpha?:number)=>void
type Add=(paint:(context:CanvasRenderingContext2D)=>void)=>number
const ink=0x111324,white=0xfffdef,mint=0x61ffc1,gold=0xffdd65
const tau=Math.PI*2

// Bake the small vector sprites once, then reuse the existing Pixi pool every frame.
export function powerPainter(add:Add,draw:Draw,view:{width:number,height:number}){
 const cache=new Map<string,number>()
 function device(i:number,part:string){
  const key=i+part
  if(!cache.has(key))cache.set(key,add(c=>stamp(c,stationArt(i,part))))
  return cache.get(key)!
 }
 const dot=add(c=>{c.fillStyle='white';c.beginPath();c.arc(80,80,79,0,tau);c.fill()})
 const glow=add(c=>{
  const v=c.createRadialGradient(80,80,0,80,80,80)
  v.addColorStop(0,'#fff');v.addColorStop(.6,'#ffffff60');v.addColorStop(1,'#fff0')
  c.fillStyle=v;c.fillRect(0,0,160,160)
 })
 const rim=add(c=>{
  c.beginPath();c.arc(80,80,73,0,tau)
  c.lineWidth=13;c.strokeStyle='#15142c';c.stroke()
  c.lineWidth=6;c.strokeStyle='white';c.stroke()
 })
 const arrow=add(c=>{
  c.lineJoin='round';c.lineWidth=13;c.strokeStyle='#111428';c.fillStyle='#fff'
  const path=new Path2D('M18 16 147 80 18 144 46 80Z')
  c.stroke(path);c.fill(path)
 })
 const marks=['1','2','3','✓','×'].map((m,index)=>add(c=>{
  c.beginPath();c.arc(80,80,73,0,tau)
  c.fillStyle=index===3?'#6affc3':index===4?'#ff7b89':'#ffdb63';c.fill()
  c.lineWidth=12;c.strokeStyle=c.fillStyle='#15142c';c.stroke()
  c.font='900 123px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(m,80,88)
 }))
 const lock=add(c=>{
  c.lineWidth=17;c.strokeStyle='#eef4ff';c.fillStyle='#eef4ff';c.beginPath();c.arc(80,66,32,Math.PI,0);c.stroke()
  c.beginPath();c.roundRect(29,64,102,74,16);c.fill()
  c.fillStyle='#272342';c.fillRect(72,84,16,33)
 })
 function segment(a:Point,b:Point,width:number,color:number,opacity=1){
  const dx=b.x-a.x,dy=b.y-a.y
  draw(-1,a.x+dx/2,a.y+dy/2,Math.hypot(dx,dy)+1,width,color,Math.atan2(dy,dx),opacity)
 }
 function cable(a:Point,b:Point,color:number,t:number,on:boolean){
  const dx=b.x-a.x,dy=b.y-a.y
  segment(a,b,19,ink);segment(a,b,10,on?color:0x767093)
  segment(a,b,3,white,on?.68:.2)
  for(let j=0;j<3;j++){
   const u=(j/3+t*.62)%1
   if(on)draw(dot,a.x+dx*u,a.y+dy*u,8,8,white)
  }
 }
 function ground(r:PowerRelay,t:number){
  const {nodes,center,spec,sign}=r,{kind}=spec
  const color=parseInt(spec.color.slice(1),16),on=t>=r.start
  const live=kind==='mirror'?nodes[r.focus]:kind==='crown'?center:nodes[0]
  const link={x:live.x,y:live.y+sign*106}
  const plug={x:link.x+70*r.flip,y:link.y+sign*48}
  const end={x:plug.x,y:plug.y+sign*330}
  if(kind==='belt'){
   for(const n of nodes){
    const a={x:center.x-164,y:n.y},b={x:center.x+164,y:n.y}
    segment(a,b,44,ink,.85);segment(a,b,33,0x426086,.72)
    for(let j=0;j<8;j++)draw(arrow,a.x+20+40*j,a.y,20,20,color,n===nodes[0]?0:Math.PI,.68)
   }
  }
  if(kind==='crown'||kind==='orbit'||kind==='valve'){
   const size=kind==='crown'?300:kind==='valve'?272:200
   draw(16,center.x,center.y,size,kind==='orbit'?160:size,color,0,.88)
   if(kind==='valve')draw(device(r.chapter,'device'),center.x,center.y,103,103,white,t*.5,.75)
  }
  cable(end,plug,color,t,on);cable(plug,link,color,t,on);cable(link,live,color,t,on)
  for(const p of [link,plug]){
   draw(dot,p.x,p.y,21,21,ink);draw(dot,p.x,p.y,11,11,on?color:0x767093)
  }
  if(kind==='rail'||kind==='valve'||kind==='erase'||kind==='memory'){
   for(let i=1;i<nodes.length;i++)cable(nodes[i-1],nodes[i],color,t,on)
  }
  for(const n of nodes){
   if(n.state==='done')continue
   const d=spec.radius*2
   draw(dot,n.x,n.y,d,d,0x12132b,0,.76)
   draw(glow,n.x,n.y,d*1.55,d*1.55,color,0,on?.69:.25)
  }
 }
 function guide(r:PowerRelay,p:Point,t:number){
  const {nodes,spec}=r,{kind,radius}=spec
  const color=parseInt(spec.color.slice(1),16),on=t>=r.start
  const wave=Math.sin(t*6)
  for(let i=0;i<nodes.length;i++){
   const n=nodes[i],{x,y,state}=n
   if(state==='done'){draw(marks[3],x,y,46);continue}
   const locked=state==='locked',fake=state==='fake'&&r.falseSignal>0
   const part=kind==='erase'&&i?'word':kind==='memory'&&i?'tomb':kind==='crown'&&i<2?'seal':'device'
   const paint=!on||locked?0xada9cc:fake?0xff697d:r.escape?gold:mint
   const d=(r.escape?120:radius)*2.17
   const fade=locked?.65:on?1:.74
   draw(rim,x,y,d,d,paint,0,fade)
   if(!locked&&on)draw(16,x,y,d+7+wave*5,d+7+wave*5,paint,t,.44)
   const size=radius*(on?1.26:1.14)
   draw(device(r.chapter,part),x,y+wave*2,size,size,white,0,fade)
   if(fake)draw(marks[4],x,y,52)
   else if(kind==='rail'||kind==='valve')draw(marks[i],x+radius*.66,y-radius*.68,39)
   else if(locked){draw(dot,x+35,y-34,45,45,ink);draw(lock,x+35,y-34,33)}
   if(r.escape)for(let k=0;k<4;k++){
    const a=k*Math.PI/2,u=105+wave*8
    draw(arrow,x+Math.cos(a)*u,y+Math.sin(a)*u,37,37,gold,a)
   }
   if(r.focus===i&&r.fraction>0)for(let k=0;k<r.fraction*36;k++){
    const a=k*tau/36-Math.PI/2
    draw(-1,x+Math.cos(a)*radius,y+Math.sin(a)*radius,15,radius*.151,gold,a)
   }
  }
  if(r.escape)return
  if((kind==='memory'||kind==='erase')&&r.step>0)draw(device(r.chapter,'device'),p.x+35,p.y-35+3*wave,40)
  const dx=r.x-p.x,dy=r.y-p.y
  const scale=Math.max(1,Math.abs(dx)/(view.width*.5-59),Math.abs(dy)/Math.max(75,view.height*.5-266))
  if(scale>1){
   const x=p.x+dx/scale,y=p.y+dy/scale,a=Math.atan2(dy,dx),u=42+wave*4
   draw(dot,x,y,71,71,ink);draw(rim,x,y,71,71,on?mint:color)
   draw(device(r.chapter,'device'),x,y,51)
   draw(arrow,x+Math.cos(a)*u,y+Math.sin(a)*u,30,30,gold,a)
  }else if(kind!=='mirror'&&Math.hypot(dx,dy)>radius&&on){
   draw(arrow,r.x,r.y-radius-26+wave*6,36,36,gold,Math.PI/2)
  }
 }
 function flash(p:Point&{color:number,born:number},t:number){
  const age=(t-p.born)/.85,d=80+490*(1-(1-age)**3),fade=1-age
  draw(glow,p.x,p.y,d,d,p.color,0,fade)
  draw(rim,p.x,p.y,d,d,mint,0,fade*fade)
  for(let j=0;j<9;j++){
   const a=tau*j/9+.22,r=(d-40)*.5,dx=Math.cos(a)*r,dy=Math.sin(a)*r
   const mid={x:p.x+dx*.48-dy*.12,y:p.y+dy*.48+dx*.12}
   const end={x:p.x+dx,y:p.y+dy}
   segment(p,mid,8,p.color,fade);segment(mid,end,8,p.color,fade)
   segment(p,mid,3,white,fade);segment(mid,end,3,white,fade)
   draw(dot,end.x,end.y,12,12,gold,0,fade)
  }
 }
 return {ground,guide,flash}
}

import type {PowerRelay} from '../domain/powerGrid'
import {routeColors,routing,type RunPower} from '../domain/powerRoute'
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
 // Reuse a single atlas sprite for each choice. Shape and colour both identify the route.
 const glyph={
  attack:add(c=>{
   c.lineJoin='round';c.lineCap='round'
   const blade=new Path2D('M49 89 L107 23 L140 18 L134 53 L70 109 Z')
   c.strokeStyle='#290f32';c.lineWidth=14;c.stroke(blade)
   c.fillStyle='#fffbdf';c.fill(blade)
   c.fillStyle='#ffb49b';c.fill(new Path2D('M60 99 L140 18 L134 53 L70 109 Z'))
   for(const [w,col] of [[30,'#290f32'],[15,'#ffcc43']] as const){
    c.lineWidth=w;c.strokeStyle=col;c.stroke(new Path2D('M28 132 L61 99 M35 77 L83 125'))
   }
  }),
  shield:add(c=>{
   c.lineJoin='round'
   const shield=new Path2D('M80 13 Q105 31 139 34 L134 85 Q129 121 80 147 Q31 121 26 85 L21 34 Q55 31 80 13 Z')
   c.lineWidth=12;c.strokeStyle='#10133e';c.stroke(shield);c.fillStyle='#fff';c.fill(shield)
   c.fillStyle='#4086ea';c.fill(new Path2D('M80 33 L121 48 L118 81 Q113 111 80 127 Q47 111 42 81 L39 48 Z'))
   c.fillStyle='#66fffe';c.fill(new Path2D('M80 33 L80 127 Q47 111 42 81 L39 48 Z'))
   c.fillStyle='#fff';c.fill(new Path2D('M80 49 L99 77 L80 102 L61 77 Z'))
  }),
  finish:add(c=>{
   c.beginPath();c.arc(80,86,51,-1.02,Math.PI+1.02);c.moveTo(80,16);c.lineTo(80,76)
   c.lineCap='round';c.strokeStyle='#301234';c.lineWidth=34;c.stroke()
   c.strokeStyle='#fffbdf';c.lineWidth=19;c.stroke()
  })
 }
 function route(power:RunPower,p:Point,t:number,center=p){
  const r=power.route
  const pulse=Math.sin(t*7)
  function marker(at:Point,key:keyof typeof glyph,enabled=true){
   const {x,y}=at,tint=enabled?routeColors[key]:0xa6a0b9,d=2*routing.reach
   draw(glow,x,y,d*1.8,d*1.8,tint,0,.65)
   draw(dot,x,y,d,d,ink,0,.96);draw(dot,x,y,d-15,d-15,tint,0,.44)
   draw(rim,x,y,d*1.09,d*1.09,tint)
   draw(glyph[key],x,y+pulse*2,d*.72,d*.72,white,0,enabled?1:.52)
   if(enabled){
    draw(16,x,y,d+18+pulse*4,d+18+pulse*4,tint,t,.64)
    for(let i=0;i<3;i++){
     const a=t*1.6+tau*i/3
     draw(-1,x+Math.cos(a)*(d*.52),y+Math.sin(a)*(d*.52),10,10,white,a+Math.PI/4)
    }
   }
  }
  function compass(at:Point,color:number,id:number){
   const dx=at.x-center.x,dy=at.y-center.y
   const scale=Math.max(1,Math.abs(dx)/(view.width*.5-59),Math.abs(dy)/Math.max(110,view.height*.5-254))
   if(scale<=1)return
   const x=center.x+dx/scale,y=center.y+dy/scale,a=Math.atan2(dy,dx)
   draw(dot,x,y,60,60,ink);draw(rim,x,y,60,60,color);draw(id,x,y,41)
   draw(arrow,x+Math.cos(a)*38,y+Math.sin(a)*38,31,31,color,a)
  }
  if(power.finish){
   const at=power.finish
   segment(p,at,6,gold,.55);marker(at,'finish');compass(at,gold,glyph.finish)
   return
  }
  if(!r||t<r.start-.35)return
  const c=r.center,active=t>=r.start&&!r.returning
  if(r.slot===2){
   // Both gaps rotate with the live hit areas.
   const gap=2*Math.asin(routing.reach/(2*routing.orbit))
   for(let half=0;half<2;half++)for(let i=0;i<15;i++){
    const a=r.angle+half*Math.PI+gap+(i+.5)*(Math.PI-2*gap)/15
    const x=c.x+Math.cos(a)*routing.orbit,y=c.y+Math.sin(a)*routing.orbit
    draw(-1,x,y,23,16,0x3f122e,a+Math.PI/2)
    draw(-1,x,y,20,10,0xff4268,a+Math.PI/2,.85)
    draw(-1,x,y,16,3,0xffdfbf,a+Math.PI/2)
   }
  }
  for(const key of ['attack','shield'] as const){
   const node=r[key],color=routeColors[key]
   if(r.slot===1){
    const a={x:node.x,y:c.y-97},b={x:node.x,y:c.y+97}
    segment(a,b,19,ink,.84);segment(a,b,6,color,.75)
   }
   segment(c,node,9,ink,.7);segment(c,node,4,color,.82)
   const dx=node.x-c.x,dy=node.y-c.y
   draw(arrow,c.x+dx*.47,c.y+dy*.47,33,33,color,Math.atan2(dy,dx),active?.93:.45)
   marker(node,key,active)
  }
  if(r.returning){
   draw(dot,c.x,c.y,110,110,ink);draw(rim,c.x,c.y,116,116,gold)
   draw(arrow,c.x,c.y,56,56,gold,Math.atan2(c.y-p.y,c.x-p.x))
  }
  compass(c,gold,glyph.finish)
 }
 return {ground,guide,flash,route}
}

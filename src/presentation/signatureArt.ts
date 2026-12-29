import type {Game} from '../game'
import type {Cast} from '../domain/signature'

type C=CanvasRenderingContext2D
type Stamp=(c:C)=>void
type Draw=(id:number,x:number,y:number,w:number,h?:number,color?:number,r?:number,a?:number)=>void
const tau=2*Math.PI
const ink='#120d38'
const paint=['#ff46ab','#17edff','#ffce39']
const reduced=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):undefined
const path=(c:C,d:string,fill:string,outline=0,color=ink)=>{
 const shape=new Path2D(d)
 if(outline){c.lineWidth=outline;c.strokeStyle=color;c.stroke(shape)}
 c.fillStyle=fill;c.fill(shape)
}
const rounded=(c:C,x:number,y:number,w:number,h:number,r:number,color:string,outline=0)=>{
 c.beginPath();c.roundRect(x,y,w,h,r)
 if(outline){c.lineWidth=outline;c.strokeStyle=ink;c.stroke()}
 c.fillStyle=color;c.fill()
}
// Local coordinates put the grip on the left edge. The runner and the overhead view share the same props.
export function instrument(c:C,hero:number,charged=false){
 c.lineCap=c.lineJoin='round'
 if(hero===0){
  rounded(c,-5,-10,56,21,3,charged?'#ffb21b':'#163477',4)
  rounded(c,-4,-10,54,18,2,charged?'#fff09b':'#66ceff')
  rounded(c,-3,-9,52,17,2,'#141842')
  for(let y=0;y<3;y++)for(let x=0;x<9;x++){
   if(y===2&&x>1&&x<7)continue
   rounded(c,-2+x*5.6,-8+y*5.15,4.7,4.3,.9,!y&&!x?'#ffb216':x===8||y===2?'#7e94d7':'#fffef2')
  }
  rounded(c,9,2,27,4.5,.9,charged?'#ffbd1a':'#18ffff')
 }else if(hero===1){
  rounded(c,-7,-2.4,40,5,2,'#dd7530',3)
  rounded(c,24,-5,10,10,1.2,charged?'#ffdf48':'#b6caff',2.5)
  path(c,'M34 -5Q44 -14 54 3Q48 1 44 5Q39 9 34 5Z','#fff1d1',3)
  path(c,'M40 -8Q48 -9 54 3Q50 1 46 4Q43 7 41 5L44 0Q41 2 37 -1Z','#13deff')
  path(c,'M44 -7Q52 -8 54 3L49 -1L48 3Z','#ff3981')
 }else{
  path(c,'M-11 -17L5 -9L15 -12L12 0L17 13L2 9L-13 17L-6 0Z',charged?'#9e56ff':'#fa304f',3)
  path(c,'M-4 -8L9 -4L9 5L-4 8L1 0Z','#fff4dc',1)
  rounded(c,5,-3,34,6,1.5,'#371b53',2)
  for(const y of [-1.5,0,1.5])rounded(c,4,y,36,.65,.3,'#fff9d1')
  path(c,'M37 -4L49 -5L48 1L38 4Z','#fa3453',3)
  for(let i=0;i<3;i++)rounded(c,39+i*4,-7,2,3,.6,'#ffcc57')
 }
}
function swoosh(c:C,brush:boolean){
 const core=brush?'#ff3f95':'#147bff'
 c.shadowColor=core;c.shadowBlur=9
 path(c,'M-29 -114C110 -101 153 20 78 92Q39 119 -8 115C89 79 116 -43 -29 -114Z',core+'cc')
 c.shadowBlur=0
 path(c,'M-18 -113C114 -82 136 45 43 106C105 48 114 -64 -18 -113Z',brush?'#37f2ff':'#49f9ff')
 path(c,'M11 -104Q167 -31 64 89Q143 -36 11 -104Z','#ffffff')
 path(c,'M38 -70Q95 -36 69 42Q110 -23 38 -70Z',brush?'#ffde49':'#b2f5ff')
}
function magic(c:C){
 const r=115,g=c.createRadialGradient(0,0,10,0,0,r)
 g.addColorStop(0,'#ec7cfc09');g.addColorStop(.72,'#914fff42');g.addColorStop(1,'#f89cffb3')
 c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,tau);c.fill()
 c.shadowColor='#f353ff';c.shadowBlur=7
 for(const [radius,width] of [[r,4],[100,2],[65,3]]){
  c.strokeStyle=radius===100?'#ff5bdf':'#fcedff';c.lineWidth=width;c.beginPath();c.arc(0,0,radius,0,tau);c.stroke()
 }
 c.strokeStyle='#ffacf9';c.lineWidth=2;c.beginPath()
 for(let i=0;i<=5;i++){const a=i*tau*.4;c.lineTo(98*Math.cos(a),98*Math.sin(a))}
 c.stroke()
 for(let i=0;i<12;i++){
  c.rotate(tau/12)
  path(c,'M-5 -108L0 -118L5 -108L0 -98Z',i%3?'#ffe779':'#fff')
 }
}
const star='M0 -101L22 -24L91 0L21 19L0 100L-19 23L-95 0L-21 -22Z'
const note='M-35 29V-70L74 -90L74 38Q68 73 34 71Q-13 67 8 31Q19 16 50 17V-43L-12 -30V50Q-22 92 -61 86Q-105 77 -76 41Q-61 27 -35 29Z'
// Draw the same baked shapes from Pixi's sprite pool and the lightweight side-view canvas.
export function signaturePainter(bake:(paint:Stamp)=>number,draw:Draw){
 const sprite=(paint:Stamp)=>bake(c=>{c.translate(128,128);c.lineCap=c.lineJoin='round';paint(c)})
 const swing=[false,true].map(brush=>sprite(c=>swoosh(c,brush)))
 const props=[0,1].map(i=>sprite(c=>{c.scale(4,4);c.translate(-23,0);instrument(c,i)}))
 const keys=[0,1].map(i=>sprite(c=>{
  rounded(c,-94,-84,188,179,30,'#187aff',23);rounded(c,-86,-79,172,133,22,i?'#ffe275':'#a6fbff')
  path(c,'M40 -55V-7H-13V-32L-59 1L-13 34V11H58V-55Z',ink)
 }))
 const droplets=paint.map(color=>sprite(c=>{
  path(c,'M-121 0Q-27 -40 47 -62C141 -77 139 73 49 62Q-14 52 -121 0',color,17)
  path(c,'M7 -26Q57 -62 77 -32Q61 -25 7 -26Z','#fff')
 }))
 const splats=paint.map(color=>sprite(c=>{
  path(c,'M-65 6Q-167 -78 -54 -46Q-21 -40 -36 -87Q-45 -125 -16 -113Q4 -111 12 -58Q19 -28 74 -77Q120 -103 85 -41Q48 2 96 7Q119 7 111 27Q110 42 66 38Q26 36 51 79Q63 107 42 105Q15 102 7 66Q-9 34 -53 89Q-88 115 -69 62Q-43 30 -86 42Q-114 46 -110 29Q-111 13 -65 6',color,6,'#312067')
  path(c,'M-48 -15Q-7 -49 16 -15Q-13 -27 -48 5Z','#ffffffb5')
 }))
 const rune=sprite(magic)
 const strings=sprite(c=>{
  // Curved staff lines travel from the guitar to the selected cluster.
  c.shadowBlur=6;c.shadowColor='#ff55ef'
  for(let i=-1;i<=1;i++){
   c.beginPath();c.moveTo(-124,i*3)
   c.bezierCurveTo(-49,-95+i*25,48,41+i*20,124,i*4)
   c.lineWidth=i?4:7;c.strokeStyle=i?'#ff9dee':'#fff8ed';c.stroke()
  }
 })
 const notes=['#ff81ed','#98fdff','#ffe86d'].map(fill=>sprite(c=>path(c,note,fill,19)))
 const sparkle=sprite(c=>path(c,star,'#fff9ae',12,'#fc73be'))
 const shadow=sprite(c=>{c.fillStyle='#110c37b0';c.beginPath();c.arc(0,0,120,0,tau);c.fill()})
 function effect(e:Cast,t:number,side:boolean){
  const u=Math.min(1,(t-e.born)/e.life),reducedMotion=reduced?.matches
  const fade=Math.min(1,(1-u)*2)*(reducedMotion?.58:1)
  const {angle:a,x,y,rank,full}=e
  const progress=reducedMotion?.64:1-(1-u)**3
  const r=e.r*(.65+.35*progress)
  if(e.kind==='smash'||e.kind==='stroke'){
   const i=Number(e.kind==='stroke'),rot=a+(progress-.66)*1.4
   draw(swing[i],x,y,r*2.19,r*2.19,0xffffff,rot,fade)
   if(!i&&full)draw(swing[i],x,y,r*2.19,r*2.19,0xffffff,rot+Math.PI,fade)
   if(!side){
    const theta=a+(progress-.54)*2
    draw(props[i],x+Math.cos(theta)*r*.54,y+Math.sin(theta)*r*.54,r*.94,r*.94,0xffffff,theta,fade)
   }
   if(!reducedMotion)for(let j=0;j<(full?7:rank>=3?5:3);j++){
    const theta=a+(j*.69-1),d=r*(.63+.45*u),s=(i?26:20)*(1-u*.6)
    draw(i?droplets[j%3]:keys[j%2],x+Math.cos(theta)*d,y+Math.sin(theta)*d,s,s,0xffffff,theta+u*2,fade)
   }
  }else if(e.kind==='paint'){
   draw(splats[rank],x,y,2*r,2*r,0xffffff,a,fade*.78)
  }else{
   if(e.origin&&!reducedMotion&&u<.62){
    const dx=x-e.origin.x,dy=y-e.origin.y,distance=Math.hypot(dx,dy)
    if(distance>68){
     const alpha=Math.min(1,3*(.62-u))
     draw(strings,x-dx*.5,y-dy*.5,distance,Math.min(195,distance*.7),0xffffff,a,.9*alpha)
     const q=Math.min(1,u*1.8)
     draw(notes[rank%3],e.origin.x+q*dx,e.origin.y+q*dy-13,38,38,0xffffff,.34,alpha)
    }
   }
   draw(rune,x,y,r*2.19,side?r*.97:r*2.19,0xffffff,side?0:progress*.6,fade*(full?1:.86))
   if(full)draw(sparkle,x,y,r*.86,r*1.22,0xffffff,u*.38,fade*.9)
   const n=reducedMotion?3:rank>=3?7:5
   for(let j=0;j<n;j++){
    const theta=j*tau/n+(side?.4:progress*1.3),s=side?35:30
    draw(j%3?notes[j%3]:sparkle,x+r*.82*Math.cos(theta),y+r*(side?.32:.82)*Math.sin(theta)-progress*32,s,s,0xffffff,Math.sin(theta)*.4,fade)
   }
  }
 }
 return {
  paint(g:Game,side=false){
   for(const e of g.signature.casts)effect(e,g.t,side)
   for(const p of g.shots)draw(droplets[p.ink??2],p.x,p.y,50,50,0xffffff,p.a)
  },
  hero(g:Game){
   const recoil=reduced?.matches?0:Math.max(0,1-(g.t-g.signature.last)*5.5)
   const step=reduced?.matches?0:Math.sin(g.t*(g.moving?16:6))*(g.moving?1:.28)
   const facing=g.facing
   draw(shadow,g.x,g.y+33,79,22)
   draw(g.hero?13+g.hero:11,g.x+facing*6*recoil,g.y-5-Math.abs(step)*4,92*facing,92+step*3,g.inv>0?0xff929c:0xffffff,facing*(recoil*.17+step*.05))
  }
 }
}
let lane:ReturnType<typeof signaturePainter>|undefined
let context:C
const sheets:HTMLCanvasElement[]=[]
export function laneSignature(c:C,g:Game){
 context=c
 lane??=signaturePainter(paint=>{
  const sheet=document.createElement('canvas');sheet.width=sheet.height=256
  paint(sheet.getContext('2d')!)
  return sheets.push(sheet)-1
 },(id,x,y,w,h=w,_color,rotation=0,opacity=1)=>{
  const ctx=context
  ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.globalAlpha=opacity
  ctx.drawImage(sheets[id],-w/2,-h/2,w,h);ctx.restore()
 })
 lane.paint(g,true)
}

import {lookFx} from './lookFx'
import type {Game} from '../game'
import atlasUrl from './crew-neon.webp'
import {instrument} from './signatureArt'
import {wear,wardrobe,type Costume} from './wardrobe'
import type {Profile} from '../meta'
import type {Pose} from './pose'
import type {Encounter} from '../domain/encounter'
import type {LaneMotion} from './laneMotion'

export const atlas=new Image()
atlas.src=atlasUrl
const heads=[
 'M53 0H199V78L184 89L192 99L181 101L181 116L146 130L106 129L80 119L78 98L50 96Z',
 'M75 0H220V133L173 132L143 125L117 129L79 118L76 100L69 95Z',
 'M43 0H213V95L193 119L163 120L115 127L85 121L67 160L40 151Z'
].map(d=>new Path2D(d))
const tintHair=new Path2D('M76 46L94 37L117 41L143 39L156 50L162 65L166 91L174 104L185 132L173 132L143 125L117 129L79 118L76 100L69 95Z')
const ink='#1a1027',skin='#ffc18e',white='#fff6e4'
const paths=new Map<string,Path2D>()
const colors=['#56fbff','#ff66b8','#ff8afd']
const outfits=new WeakMap<Game,Costume>()
type Point=[number,number]

export function animatePilot(root:HTMLElement,f:Encounter,m:LaneMotion){
 const {g}=f
 let canvas=root.querySelector<HTMLCanvasElement>('.runner')
 if(!canvas){
  canvas=document.createElement('canvas');canvas.width=600;canvas.height=400;canvas.className='runner'
  root.append(canvas)
 }
 if(!atlas.naturalWidth)return
 root.classList.add('animated')
 if(root.dataset.motion!==m.motion)root.dataset.motion=m.motion
 paintPilot(canvas.getContext('2d')!,g,m,2)
}

// The lobby, costume preview and field use the same articulated rig.
export function paintPilot(c:CanvasRenderingContext2D,g:Game,m:LaneMotion,scale=1){
 const s=g.circuit.profile,h=g.hero
 let look=outfits.get(g)
 if(!look){look=wardrobe(s,h);outfits.set(g,look)}
 const charged=m.full||g.evolutions.has(m.part)||g.powerRank(g.levels[m.part])>=4
 c.setTransform(scale,0,0,scale,150*scale,128*scale)
 c.clearRect(-150,-128,300,200)
 paintBody(c,h,look,m,g.t,charged,s.identity.effects[h])
}

const showcase:Pose[]=[
 [0,-26,.025,-.04,-17,-32,.30,14,0],
 [0,-26,-.03,.06,16,-33,-.96,13,0],
 [0,-26,-.045,.065,-6,-29,-.39,15,-4]
]
export function portraitPose(c:CanvasRenderingContext2D,h:number,s:Profile,look=wardrobe(s,h)){
 const w=c.canvas.width,k=w/(look.layers[2]?134:123)
 c.save()
 c.setTransform(k,0,0,k,w*.47,w*.949)
 paintBody(c,h,look,{pose:showcase[h],part:h,full:false,reverse:false,motion:'ready',age:1,
  force:0,wind:0,kick:0,stride:0,step:0,run:0,reduced:true},0,false,false,true)
 c.restore()
}

export function paintBody(c:CanvasRenderingContext2D,h:number,look:Costume,m:LaneMotion,time:number,glow:boolean,fx:boolean,preview=false){
 const {layers}=look
 c.lineCap=c.lineJoin='round'
 const {part,step,run,force,kick,wind,full}=m
 const [hip,waist,lean,nod,gx,gy,angle,feet,pick]=m.pose
 const sway=m.reduced?0:Math.sin(time*9)
 const cos=Math.cos(lean),sin=Math.sin(lean)
 const shoulder=(dx:number):Point=>[hip+dx*cos+15*sin,waist+dx*sin-15*cos]
 const grip=(x:number,y:number):Point=>[gx+x*Math.cos(angle)-y*Math.sin(angle),gy+x*Math.sin(angle)+y*Math.cos(angle)]
 const fill=(color:string,width=2.25)=>{
  c.fillStyle=color;c.fill()
  if(width){c.strokeStyle=ink;c.lineWidth=width;c.stroke()}
 }
 const oval=(x:number,y:number,a:number,b:number,color:string,width=2.25)=>{
  c.beginPath();c.ellipse(x,y,a,b,0,0,7);fill(color,width)
 }
 const path=(d:string,color:string,line=2.25)=>{
  let p=paths.get(d)
  if(!p){p=new Path2D(d);paths.set(d,p)}
  c.fillStyle=color;c.fill(p)
  if(line){c.lineWidth=line;c.strokeStyle=ink;c.stroke(p)}
 }
 const line=(x:number,y:number,a:number,b:number,w:number,color:string)=>{
  c.beginPath();c.moveTo(x,y);c.lineTo(a,b)
  c.lineWidth=w;c.strokeStyle=color;c.stroke()
 }
 const legs=look.shirt?.shade??['#493951','#ffaf1e','#392b44'][h]
 const top=look.shirt?.main??[white,'#ffbf26','#352b41'][h]
 const sleeve=look.shirt?.shade??(h===1?white:top)
 const lift=part===1&&full&&!m.reduced?Math.max(0,-waist-25):0
 oval(0,-1,feet+17,4,'#100b4299',0)
 if(fx)lookFx(c,h,time,m.age,step,run,m.reduced)
 if(!m.reduced){
  const trail=run||m.motion==='strike'&&part!==2&&full
  if(trail)for(let j=0;j<4;j++){
   const a=run?(step/5+j*.25)%1:Math.min(1,m.age*5+j*.08)
   c.globalAlpha=(1-a)*.89
   oval(-feet-6-a*39,-3-a*a*9,1+6*a,1+4*a,j%2?colors[h]:white,0)
  }
  c.globalAlpha=1
 }
 c.translate(-kick*5,0)
 // Plant the toes through the transfer of weight. Each knee and heel has its own running phase.
 for(const side of [1,-1]){
  const swing=side*m.stride,liftFoot=m.reduced?0:run*Math.max(0,side*Math.cos(step))
  const foot=side*feet*(1-run)+(24*swing-6)*run
  const fy=-6-lift-liftFoot*17-run*4*swing*swing
  const knee=(hip+foot)*.5+liftFoot*13+3+Math.max(0,waist+24)*.42
  const ky=(waist+fy)*.5-2
  for(const w of [4,0]){
   line(hip+side*5,waist,knee,ky,11+w,w?ink:legs)
   line(knee,ky,foot,fy,9+w,w?ink:legs)
  }
  if(h===2)line(knee-2,ky,knee+2.5,ky-1,1.8,'#ffbc8b')
  if(h===1)oval(knee,ky-1,2.6,2,side>0?'#ff417e':'#21d7ed',0)
  c.save();c.translate(foot,fy);c.rotate(run*swing*.45+.18*liftFoot)
  if(layers[6])wear(c,layers,6)
  else{
   path('M-7 3L-6 -4Q-4 -8 4 -5L8 -2Q14 -1 12 4Z',h===0?'#ffb52c':h===1?'#ff901e':'#383149')
   path('M-7 1Q-3 3 4 1Q7 -5 12 0L13 4Q5 7 -7 5Z',white,1.8)
   line(-1,-3,3,-3,1.7,white)
  }
  c.restore()
 }
 const gripHand:Point=[gx,gy]
 const frets=27+(m.reverse?6:0)+force*2
 const far:Point=preview&&part===0?grip(41,1):part===2?grip(frets,0):part===0&&run<.1&&gx>1?grip(7,2):
  [hip+14+run*6-m.stride*9-force*(part===1?32:2),waist-6-force*3]
 const near=part===2?grip(3,pick):gripHand
 function arm(side:number,to:Point){
  const [ax,ay]=shoulder(side*9),[bx,by]=to
  const reach=Math.hypot(bx-ax,by-ay)
  const bend=Math.sqrt(Math.max(0,13**2-(reach/2)**2))
  const elbow=(ax+bx)/2+side*bend*.82,ey=(ay+by)/2+bend*.65+1
  for(const w of [4,0]){
   line(ax,ay,elbow,ey,10+w,w?ink:sleeve)
   line(elbow,ey,bx,by,8+w,w?ink:h===2?top:skin)
  }
  if(side<0&&layers[5]){
   const a=Math.atan2(by-ey,bx-elbow)
   c.save();c.translate(bx-8*Math.cos(a),by-8*Math.sin(a));c.rotate(a)
   wear(c,layers,5);c.restore()
  }
 }
 function hand([x,y]:Point,front:boolean){
  oval(x,y,5.9,6.2,skin)
  line(x-2,y-2,x+.7,y-3,1.8,'#ffe3b8')
  if(layers[3]){
   c.save();c.translate(x,y);c.scale(front?1:-1,1)
   wear(c,layers,3);c.restore()
  }
 }
 arm(1,far)
 if(part!==2)hand(far,false)
 c.save();c.translate(hip,waist);c.rotate(lean-.1*kick)
 if(layers[7])wear(c,layers,7,-16,-12)
 else if(h===0)oval(-12,-11,9,14,'#007792')
 if(h===0&&!layers[7]){
  c.save();c.translate(-4,-19);c.rotate(.09*sway-.22*force-.12*m.stride)
  path('M6 0Q-12 1 -25 -4Q-37 -6 -46 3L-39 2L-35 8Q-24 3 -12 6Q3 9 6 0Z','#f32a42')
  path('M0 1Q-26 -5 -36 -1Q-19 -2 0 4Z','#ff8259',0)
  c.restore()
 }
 path('M-12 -22Q0 -26 11 -22L15 1Q0 4 -14 1Z',top)
 if(layers[1])wear(c,layers,1)
 else if(h===0){
  path('M-9 -23L2 -17L9 -22L7 -12L2 -16L-2 -12Z',white,1.6)
  path('M-2 -16H5L4 -12L7 -4L3 -1L0 -5L1 -12Z','#ff3336',1.5)
  line(-9,0,10,0,3,ink);line(-1,0,3,0,3,'#ffb733')
 }else if(h===1){
  path('M-8 -24H8V-12H-8Z',white)
  for(const dx of [-8,8])oval(dx,-15,2,2,'#fff09b',1.35)
  path('M-6 -10H6V-5Q1 1 -6 -5Z','#ff9616',1.5)
  oval(8,-6,2,3,'#03e0df',0)
 }else{
  path('M-7 -22H8L5 -1H-5Z',white,1.7)
  path('M-14 -21H-6L-4 -2L-14 -13L-9 -15ZM6 -21H14L11 -16L15 -14L5 -4Z','#51405b',1.55)
  path('M0 -16H5L1 -11H4L-2 -5V-10H-4Z','#ff398f',0)
 }
 wear(c,layers,4,1,-18)
 c.restore()
 function prop(){
  c.save();c.translate(gx,gy);c.rotate(angle)
  if(part===2)c.scale(1.16,1.12)
  if(part===1)c.scale(1.12,1.24)
  if(part===0)c.scale(1.04,1.09)
  instrument(c,part,glow)
  if(part===0){
   path('M39 -6H47V1H39Z',glow?'#ffbb29':'#19e3f5',1.1)
   path('M45 -5V-2H42L42 -1L40 -3L42 -4V-3H44V-5Z',white,0)
  }else if(part===1){
   line(10,-2,20,-2,1.55,'#ffcf73')
   path('M43 -5Q51 -5 53 2Q49 -1 45 -1Z','#ffef57',0)
  }else{
   path('M-6 5L-5 7H-3L-5 9L-4 11L-7 10L-9 11L-8 8L-10 7H-7Z','#ffdf45',.9)
   line(6,-2.5,6,2.5,2.2,ink)
  }
  wear(c,layers,0)
  if(!m.reduced&&(wind>0||m.motion==='strike')){
   const x=part===2?5:47
   const a=wind||Math.max(0,1-m.age*7)
   const size=(full?13:8)*a
   c.translate(x,-4)
   if(size>0){
    c.scale(size/10,size/10)
    path('M-2 -2L0 -12L2 -2L11 0L2 2L0 12L-2 2L-11 0Z','#fffbd8',0)
   }
  }
  c.restore()
 }
 const headX=hip+3*cos+44*sin,headY=waist+3*sin-44*cos
 const nearest=Math.max(0,Math.min(55,(headX-gx)*Math.cos(angle)+(headY-gy)*Math.sin(angle)))
 const tip=grip(nearest,0)
 const back=part!==2&&(angle< -1.32||Math.hypot(tip[0]-headX,tip[1]-headY)<24)
 if(back)prop()
 c.save();c.translate(hip,waist);c.rotate(lean-.13*kick)
 c.translate(3,-44);c.rotate(nod+.025*m.stride)
 c.save();c.scale(-.4,.4);c.translate(-125,-69)
 if(h===1&&layers[2]){
  path('M73 84Q70 26 123 20Q180 21 181 85L171 111L150 90L96 77L80 100Z','#382027',5)
  c.clip(tintHair)
 }else c.clip(heads[h])
 const w=atlas.naturalWidth/3
 c.drawImage(atlas,h*w,0,w,atlas.naturalHeight,0,0,250,250)
 c.restore()
 wear(c,layers,2)
 c.restore()
 if(part===2){
  prop();hand(far,false)
  if(!m.reduced&&m.age<.125){
   c.save();c.translate(gx,gy);c.rotate(angle)
   const u=m.age/.125
   c.globalAlpha=1-u
   c.beginPath();c.arc(2,0,10+u*15,-1.3,1.48)
   c.lineWidth=3;c.strokeStyle='#fff36c';c.stroke()
   c.restore()
  }
 }
 arm(-1,near)
 if(!back&&part!==2)prop()
 hand(near,true)
}

import {looks} from '../domain/identity'
import {lookFx} from './lookFx'
import type {Game} from '../game'
import {costumes,type Costume} from './wardrobe'
import {coatBack,jacket,sneakers,expression,instrument,ambience} from './costumeArt'
import type {Pose} from './pose'
import type {Encounter} from '../domain/encounter'
import type {LaneMotion} from './laneMotion'

export {pilotReady} from './costumeArt'
const ink='#1a1027',skin='#ffc18e',white='#fff6e4'
const paths=new Map<string,Path2D>()
const colors=['#56fbff','#ff66b8','#ff8afd']
type Point=[number,number]

export function animatePilot(root:HTMLElement,f:Encounter,m:LaneMotion){
 const {g}=f
 let canvas=root.querySelector<HTMLCanvasElement>('.runner')
 if(!canvas){
  canvas=document.createElement('canvas');canvas.width=600;canvas.height=400;canvas.className='runner'
  root.append(canvas)
 }
 const rank=String(g.circuit.outfitRank)
 if(canvas.dataset.outfit!==rank)canvas.dataset.outfit=rank
 root.classList.add('animated')
 if(root.dataset.motion!==m.motion)root.dataset.motion=m.motion
 paintPilot(canvas.getContext('2d')!,g,m,2)
}

// The lobby, costume preview and field use the same articulated rig.
export function paintPilot(c:CanvasRenderingContext2D,g:Game,m:LaneMotion,scale=1){
 const s=g.circuit.profile,h=g.hero
 const look=costumes[h][g.circuit.outfitRank]
 const charged=m.full||g.evolutions.has(m.part)||g.powerRank(g.levels[m.part])>=4
 c.setTransform(scale,0,0,scale,150*scale,128*scale)
 c.clearRect(-150,-128,300,200)
 paintBody(c,h,look,m,g.t,charged,s.identity.effects[h])
}

// Feet at y=0. Present all outfits, including an empty bag, on one fixed camera.
// Tools rest outside the jacket. Keyon's hand anchors the top of the keyboard.
const showcase:Pose[]=[
 [0,-26,.015,-.015,-29,-41,1.61,12,0],
 [0,-26,-.03,.04,26,-29,-1.38,12,0],
 [0,-26,-.04,.04,-30,-14,-1.62,12,0]
]
export function portraitPose(c:CanvasRenderingContext2D,h:number,look:Costume){
 const w=c.canvas.width,k=c.canvas.height/114
 c.save()
 c.setTransform(k,0,0,k,w*.5,c.canvas.height*.947)
 c.imageSmoothingQuality='high'
 paintBody(c,h,look,{pose:showcase[h],part:h,full:false,reverse:false,motion:'ready',age:1,
  force:0,wind:0,kick:0,stride:0,step:0,run:0,reduced:true},0,false,false,true)
 c.restore()
}

export function paintBody(c:CanvasRenderingContext2D,h:number,look:Costume,m:LaneMotion,time:number,glow:boolean,fx:boolean,preview=false){
 // Keep the grade silhouette visible under the optional crew colourway.
 if(fx)look={...look,trim:looks[h].tone,light:looks[h].shine,sleeve:['#293f78','#ba4876','#593c91'][h],legs:['#122041','#45305b','#241746'][h]}
 const {legs,sleeve,rank,trim}=look
 c.lineCap=c.lineJoin='round'
 const {part,step,run,force,kick,wind,full}=m
 const [hip,waist,lean,nod,handX,handY,rotation,feet,pick]=m.pose
 const rest=part===0?1-Math.min(1,Math.max(run,force,wind)*1.6):0
 const gx=handX+(-29-handX)*rest,gy=handY+(-41-handY)*rest
 const planted=run>0||(wind>0&&!m.reverse)?1.61-Math.PI*2:1.61
 const angle=rotation+(planted-rotation)*rest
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
 const lift=part===1&&full&&!m.reduced?Math.max(0,-waist-25):0
 oval(0,-1,feet+17,4,'#100b4299',0)
 c.save()
 c.translate(hip+18*sin,waist+26)
 ambience(c,look,m.reduced?0:time)
 c.restore()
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
 c.save();c.translate(hip,waist);c.rotate(lean-.1*kick)
 coatBack(c,look,.08*sway-.16*force-.12*m.stride)
 c.restore()
 // Plant the toes through the transfer of weight. Each knee and heel has its own running phase.
 for(const side of [1,-1]){
  const swing=side*m.stride,liftFoot=m.reduced?0:run*Math.max(0,side*Math.cos(step))
  const foot=side*feet*(1-run)+(24*swing-6)*run
  const fy=-6-lift-liftFoot*17-run*4*swing*swing
  const knee=(hip+foot)*.5+liftFoot*13+side*3+run*3+Math.max(0,waist+24)*.42
  const ky=(waist+fy)*.5-2
  for(const w of [3.1,0]){
   line(hip+side*5,waist,knee,ky,11+w,w?ink:legs)
   line(knee,ky,foot,fy,9.5+w,w?ink:legs)
  }
  line(hip+side*4,waist,knee-side*2,ky+1,4,'#2413333c')
  line(knee+side*3,ky-2,knee+side*2,ky+1,1.45,'#ffffff36')
  if(h===2&&rank<3)line(knee-2,ky,knee+2.5,ky-1,1.8,'#ffbc8b')
  if(h===1&&rank===0)oval(knee,ky-1,2.6,2,side>0?'#ff417e':'#21d7ed',0)
  c.save();c.translate(foot,fy);c.rotate(run*swing*.45+.18*liftFoot)
  if(side<0&&preview)c.scale(-1,1)
  sneakers(c,look)
  c.restore()
 }
 const gripHand:Point=[gx,gy]
 const frets=27+(m.reverse?6:0)+force*2
 const far:Point=preview?(h===1?gripHand:[20,-24]):part===2?grip(frets,0):part===0&&run<.1&&gx>1?grip(7,2):
  [hip+19+run*3-m.stride*9-force*(part===1?32:2),waist-3-force*3]
 const near:Point=preview&&h===1?[-20,-26]:preview&&h===2?grip(22,0):part===2?grip(3,pick):gripHand
 function arm(side:number,to:Point){
  const [ax,ay]=shoulder(side*9),[bx,by]=to
  const reach=Math.hypot(bx-ax,by-ay)
  const bend=Math.sqrt(Math.max(0,12.8**2-(reach/2)**2))
  const down=Math.min(1,Math.max(0,(by-ay)/16))
  const elbow=(ax+bx)/2+side*bend*(.22+.76*down)
  const ey=(ay+by)/2+bend*(.94-1.23*down)
  // Tuck the upper sleeve beneath the shoulder cap, and fold the forearm
  // over it. The elbow and cuff follow the wrist through every attack frame.
  const long=rank>=2&&!(rank===2&&h===0)&&!(h===1&&rank>=4)
  const fabric=long?sleeve:skin
  for(const w of [3.25,0]){
   line(ax,ay,elbow,ey,10+w,w?ink:sleeve)
   line(elbow,ey,bx,by,8+w,w?ink:sleeve)
  }
  if(!long)line(elbow*.67+bx*.33,ey*.67+by*.33,bx,by,7.7,fabric)
  line(ax-side*2,ay+2,elbow-side*2,ey+1,3.8,'#220c372f')
  line(elbow-side*2,ey+1,bx-side*2,by,2.5,'#42133036')
  line(elbow+side*2,ey-2,elbow+side*2,ey+.2,1.65,'#fffdfa77')
  const forearm=Math.hypot(bx-elbow,by-ey)
  if(forearm>7.5){
   c.save();c.translate(bx,by);c.rotate(Math.atan2(by-ey,bx-elbow))
   c.translate(-Math.min(forearm*.75,10),0)
   path('M-1 -4.8Q1 -5 2 -4L2 4Q1 5 -1 4.8Q.2 0 -1 -4.8Z',rank>=4?trim:sleeve,1.05)
   line(0,-3,.5,-3,1.35,white)
   c.restore()
  }
 }
 function hand([x,y]:Point,right=false){
  c.save();c.translate(x,y);c.scale(right?-1:1,1)
  c.rotate(right?-.13:.12)
  path('M-6 -2Q-6 -6 -1 -6Q5 -7 6 -3L6 2Q6 7 0 6Q-5 6 -5 3Q-7 1 -6 -2Z',skin,1.65)
  path('M-5 2Q-1 6 5 0Q6 5 1 5Q-3 6 -5 2Z','#ed855b',0)
  path('M-6 -1Q-4 -1 -1 0L-1 -1Q-2 -2 -6 -2ZM-5 2L-1 2.5L-1 1.5L-5 1Z','#a44733',0)
  path('M0 -5Q6 -6 6 -2L4 1Q1 3 1 0L2 -2L0 -2Q-2 -3 0 -5Z',skin,1)
  line(-3,-4,-1.5,-4,1.25,'#fff1d2')
  if(rank>=5)path('M3 1Q5 0 6 -2L7 2Q7 7 0 7L-3 6L-1 4Z',trim,1.15)
  c.restore()
 }
 arm(1,far)
 const frontArm=!!run||!!force||!preview&&part!==0
 if(!frontArm)arm(-1,near)
 c.save();c.translate(hip,waist);c.rotate(lean-.1*kick)
 oval(0,-22,6,5,skin,1.5)
 jacket(c,look)
 c.restore()
 if(part!==2&&!preview)hand(far,true)
 function prop(){
  c.save();c.translate(gx,gy);c.rotate(angle)
  if(part===2)c.scale(preview?1:1.16,preview?0.94:1.12)
  if(part===1)c.scale(preview?1:1.12,preview?1.05:1.24)
  if(part===0)c.scale(1.04-.25*rest,1.09-.29*rest)
  if(glow&&m.force>.2&&!m.reduced){c.shadowBlur=4;c.shadowColor=look.light}
  instrument(c,part,rank)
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
 const back=!preview&&part!==2&&(angle< -1.32||Math.hypot(tip[0]-headX,tip[1]-headY)<24)
 if(back)prop()
 c.save();c.translate(hip,waist);c.rotate(lean-.13*kick)
 c.translate(3,-44);c.rotate(nod+.025*m.stride)
 expression(c,look)
 c.restore()
 if(preview){
  prop();hand(far,true);hand(near)
  return
 }
 if(part===2){
  prop();hand(far,true)
  if(!m.reduced&&m.age<.125){
   c.save();c.translate(gx,gy);c.rotate(angle)
   const u=m.age/.125
   c.globalAlpha=1-u
   c.beginPath();c.arc(2,0,10+u*15,-1.3,1.48)
   c.lineWidth=3;c.strokeStyle='#fff36c';c.stroke()
   c.restore()
  }
 }
 if(frontArm)arm(-1,near)
 if(!back&&part!==2)prop()
 hand(near)
}

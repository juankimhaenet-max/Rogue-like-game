import atlasUrl from './crew-neon.webp'
import {instrument} from './signatureArt'
import {weaponOf} from '../domain/encounter'
import {sprites} from './wardrobe'
import type {Encounter} from '../domain/encounter'
import {palette} from '../gearArt'
import {gear} from '../meta'

const atlas=new Image()
atlas.src=atlasUrl
const reduceEffects=matchMedia('(prefers-reduced-motion: reduce)')
const heads=[
 'M53 0H199V78L184 89L192 99L181 101L181 116L146 130L106 129L80 119L78 98L50 96Z',
 'M75 0H220V133L173 132L143 125L117 129L79 118L76 100L69 95Z',
 'M43 0H213V95L193 119L163 120L115 127L85 121L67 160L40 151Z'
].map(d=>new Path2D(d))
const ink='#321c20',skin='#ffcc9c',white='#fff5dc'
const clamp=(n:number)=>Math.max(0,Math.min(1,n))
export function animatePilot(root:HTMLElement,f:Encounter,distance:number){
 const {g}=f,s=g.circuit.profile,h=g.hero
 let canvas=root.querySelector<HTMLCanvasElement>('.runner')
 if(!canvas){
  canvas=document.createElement('canvas');canvas.width=600;canvas.height=400;canvas.className='runner'
  root.append(canvas)
 }
 if(!atlas.naturalWidth)return
 root.classList.add('animated')
 const c=canvas.getContext('2d')!
 c.setTransform(2,0,0,2,300,256)
 c.clearRect(-150,-128,300,200)
 c.lineCap=c.lineJoin='round'
 const age=g.t-f.struck,run=f.running&&!f.retry,phase=distance*.075
 const delay=g.cd[weaponOf(s)]
 const prep=f.windup<.14?f.windup:delay>0&&delay<.14?.14-delay:0
 const wind=clamp(prep/.06)*clamp((.14-prep)/.08)
 const strike=Math.max(clamp((prep-.08)/.06),clamp(1-Math.max(0,age-.1)/.19))
 root.dataset.motion=run?'run':strike?'strike':wind?'windup':'ready'
 const stride=run?Math.sin(phase):0
 const bounce=run?Math.abs(stride)*6:Math.sin(g.t*5)*1.3
 const item=(i:number)=>s.bag.find(a=>a.uid===s.load[i])?.id
 const stamp=(i:number,x:number,y:number,w:number)=>{
  const id=item(i)
  if(id!==undefined)c.drawImage(sprites[id],x-w/2,y-w/2,w,w)
 }
 const paint=(fill:string,w=2.2)=>{
  c.fillStyle=fill;c.fill();c.lineWidth=w;c.strokeStyle=ink;c.stroke()
 }
 const oval=(x:number,y:number,a:number,b:number,color:string)=>{
  c.beginPath();c.ellipse(x,y,a,b,0,0,7);paint(color)
 }
 const path=(d:string,color:string)=>{
  const p=new Path2D(d);c.fillStyle=color;c.fill(p);c.lineWidth=2.3;c.strokeStyle=ink;c.stroke(p)
 }
 const limb=(x:number,y:number,a:number,b:number,w:number,color:string)=>{
  c.beginPath();c.moveTo(x,y);c.lineTo(a,b)
  c.strokeStyle=ink;c.lineWidth=w+4;c.stroke()
  c.strokeStyle=color;c.lineWidth=w;c.stroke()
 }
 const pants=['#493342','#ffb327','#352a38'][h],shirt=item(1)
 const top=shirt===undefined?[white,'#ffc32a','#47313d'][h]:palette[gear[shirt].set]
 c.fillStyle='#42231b48';c.beginPath();c.ellipse(0,-1,31,4,0,0,7);c.fill()
 if(run&&!reduceEffects.matches)for(let j=0;j<4;j++){
  const a=(distance/72+j*.25)%1
  c.fillStyle='rgba(255,248,215,'+(.85-a*.8)+')'
  c.beginPath();c.arc(-12-a*41,-3-a*a*11,2+4*a,0,7);c.fill()
 }
 c.translate(0,-26-bounce)
 for(const side of [-1,1]){
  const swing=side*stride,lift=run?Math.max(0,side*Math.cos(phase)):0
  const foot=run?24*swing-7:side*(12+strike*7)
  const height=20+bounce-lift*17-(run?5*swing*swing:0)
  const knee=foot*.45+lift*15+3
  limb(side*5,0,knee,height*.45,10,pants);limb(knee,height*.45,foot,height,8,pants)
  c.save();c.translate(foot,height);c.rotate(run?swing*.44:0)
  if(item(6)!==undefined)stamp(6,1,-1,22)
  else{oval(2,1,9,5,h?white:'#ffbd30');limb(-5,4,9,4,2,white)}
  c.restore()
 }
 c.rotate(run?.27:.06+strike*.26-wind*.18)
 stamp(7,-15,-13,32)
 limb(6,-15,19-stride*10,-6,8,top);oval(19-stride*10,-5,5,5,skin)
 path('M-12 -22H10L15 1H-14Z',top)
 if(h===0)path('M-4 -20L4 -16L8 -20L5 -12L8 -5L3 -2L1 -11Z','#ff4333')
 if(h===1)path('M-9 -21V-9H9V-21M-6 -8H6V-2H-6Z','#ff9236')
 if(h===2)path('M-6 -21H7L1 -8Z',white)
 if(h===0)path('M5 -19Q-13 -10 -30 -14L-48 '+(-6+stride*6)+'L-43 -16Q-26 -26 5 -23Z','#fa433c')
 stamp(4,4,-13,16)
 c.save();c.translate(3,-46);c.rotate(run?-.15:-strike*.18)
 c.scale(-.405,.405);c.translate(-125,-69)
 c.clip(heads[h]);const w=atlas.naturalWidth/3
 c.drawImage(atlas,h*w,0,w,atlas.naturalHeight,0,0,250,250)
 c.restore()
 stamp(2,4,-58,28)
 const handX=run?-17-stride*10:6+strike*24-wind*22
 const handY=run?-8+stride*6:-10-wind*9+strike*3
 limb(-9,-14,handX,handY,9,top)
 stamp(5,handX-5,handY+2,12)
 c.save();c.translate(handX,handY)
 const tool=weaponOf(s)
 if(tool<3){
  if(tool===2)c.rotate(run?-.8+stride*.1:-.52-wind*.15+strike*.3)
  else c.rotate(run?-2.14+stride*.15:-1.06-wind*1.35+strike*1.02)
  instrument(c,tool,g.levels[tool]>=4)
 }else if(item(0)!==undefined){
  c.rotate(run?-1.3+stride*.15:-.11-wind*1.84+strike*.49);stamp(0,19,-19,51)
 }else{
  c.rotate(-.7-wind+strike*.64);instrument(c,h)
 }
 c.restore()
 oval(handX,handY,6,6,skin);stamp(3,handX,handY,16)
 if(tool>=3&&age<.17&&!reduceEffects.matches){
  c.rotate(-.2)
  c.globalAlpha=1-age/.17
  c.beginPath();c.arc(0,-8,63,-1.38,.38);c.lineWidth=6;c.strokeStyle=['#fff39a','#64faff','#ff9bfb'][h];c.stroke()
  c.lineWidth=2;c.strokeStyle='white';c.stroke();c.globalAlpha=1
 }
}

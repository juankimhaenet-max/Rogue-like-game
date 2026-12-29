import {bounded,type LaneSkill} from '../domain/bossSkills'
import {grid} from '../domain/powerGrid'
import {stamp} from './arena'
import {skillIcon} from './skillArt'

const art=new Map<number,HTMLCanvasElement>()
function glyph(chapter:number){
 if(!art.has(chapter)){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=160
  stamp(canvas.getContext('2d')!,skillIcon(chapter))
  art.set(chapter,canvas)
 }
 return art.get(chapter)!
}
const tau=Math.PI*2
export function laneSkill(c:CanvasRenderingContext2D,skill:LaneSkill,time:number,pilot:number,boss:number,reduced:boolean){
 const {chapter,started,charge}=skill,{id,beats}=skill.skill
 const age=time-started
 if(!Number.isFinite(age))return
 const {color,light,metal}=grid.stations[chapter],Y=202
 const x=boss-21,y=Y-19,tx=pilot,ty=Y-5
 const icon=glyph(chapter)
 c.save()
 c.lineCap=c.lineJoin='round'
 const sign=(skill.index%2?1:-1)
 function draw(x:number,y:number,size:number,a=0){
  c.save();c.translate(x,y);c.rotate(a)
  c.drawImage(icon,-size*.5,-size*.5,size,size);c.restore()
 }
 function path(coords:number[],stroke:string,width:number){
  c.beginPath();c.moveTo(coords[0],coords[1])
  for(let i=2;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1])
  c.lineWidth=width;c.strokeStyle=stroke;c.stroke()
 }
 function ray(points:number[],width:number){
  path(points,'#16162ac2',width+5);path(points,color,width);path(points,light,width*.44)
 }
 function arc(x:number,y:number,r:number,start:number,end:number,width:number,stroke:string){
  c.beginPath();c.arc(x,y,r,start,end);c.lineWidth=width;c.strokeStyle=stroke;c.stroke()
 }
 function impact(u:number){
  for(let k=0;k<8;k++){
   const a=k*tau/8+.34,r=12+u*48,dx=Math.cos(a),dy=Math.sin(a)
   path([tx+r*dx,ty+r*dy,tx+(r+17)*dx,ty+(r+17)*dy],k%2?light:color,5)
  }
 }
 if(age<charge){
  const u=age/charge,r=42-17*u
  arc(x,y,r,0,tau,6,metal);arc(x,y,r,-Math.PI/2,u*tau-Math.PI/2,5,light)
  draw(x,y,31+16*u)
  if(!reduced){
   for(let k=0;k<4;k++){
    const a=tau*k/4+u*3
    const dx=Math.cos(a),dy=Math.sin(a)
    path([x+dx*(r+4),y+dy*(r+4),x+dx*(r+15),y+dy*(r+15)],light,4)
   }
  }
 }
 for(let j=0;j<beats.length;j++){
  const offset=age-charge-beats[j]
  if(offset<-.32||offset>.38)continue
  const v=bounded(1+offset/.32),u=bounded(offset/.38)
  const px=x+(tx-x)*v,py=y+(ty-y)*v
  c.globalAlpha=reduced?.78:1-u*.8
  if(reduced){
   if(offset>=0)draw(tx+24,ty,44)
   continue
  }
  const tilt=j%2?1:-1
  switch(id){
   case 'cleave':case 'undertow':{
    const a=tilt*(v*2.45-1.2)
    const cy=ty-Math.sin(a)*58
    arc(px+50,ty,62,Math.PI-.98,Math.PI+.98,16,color)
    arc(px+50,ty,65,Math.PI-.98,Math.PI+.98,5,light)
    draw(px+50-Math.cos(a)*62,cy,68,a+tilt*1.4)
    break
   }
   case 'fissure':case 'inferno':case 'thunder':{
    const origin=ty-(id==='fissure'?-65:126)*(1-v)
    if(id==='thunder'){
     const coords=[tx+43,77,tx+12,117,tx+38,115,tx-7,157,tx+17,157,tx,ty]
     if(offset>=0)ray(coords,16)
    }else if(offset>=0){
     for(let k=-1;k<=1;k++)draw(tx+k*32,ty-12-u*27,58+16*(1-Math.abs(k)),k*.2)
    }
    draw(tx+tilt*(1-v)*46,origin,47+18*u)
    break
   }
   case 'icicles':case 'skewer':case 'trident':case 'press':{
    const spread=id==='trident'||id==='icicles'?1:0
    for(let k=-spread;k<=spread;k++){
     const shift=k*28*(1-v*.4)
     ray([x+20,y+k*19,px,py+shift],id==='skewer'?16:6)
     draw(px,py+shift,k===0?54:36,-2.34)
    }
    if(id==='press')for(let k of [-1,1])ray([tx-37,ty+k*(22+45*(1-v)),tx+37,ty+k*(22+45*(1-v))],13)
    break
   }
   case 'forecast':case 'scan':
    arc(tx,ty,55-30*v,0,tau,5,color)
    draw(x,y,60)
    if(id==='scan'||offset>=0)ray([x,y,px,py-sign*68*(1-v)],id==='scan'?13:19)
    else draw(tx,ty,33)
    break
   case 'tide':case 'pyre':case 'tomb':{
    const size=id==='tide'?34+u*23:70-45*v+23*u
    const center=id==='tide'?px:tx
    arc(center,ty,size,0,tau,13,color);arc(center,ty,size-4,0,tau,4,light)
    for(let i=0;i<5;i++){
     const a=tau*i/5+v*sign
     draw(center+size*Math.cos(a),ty+size*Math.sin(a),31,a+1)
    }
    break
   }
   case 'zigzag':
    ray([x,y,x-25,y-34,px+20,py+22,px,py],17)
    draw(px,py,61)
    break
   case 'hashtag':case 'edict':
    for(const a of [j*.78,j*.78+1.57]){
     const dx=Math.cos(a)*72*v,dy=Math.sin(a)*72*v
     for(const d of id==='hashtag'?[-17,17]:[0])ray([tx-dx+d,ty-dy+d,tx+dx+d,ty+dy+d],10)
    }
    draw(tx,ty-55*(1-v),44)
    break
   case 'spirits':case 'echo':case 'reset':
    for(let k=-1;k<=1;k++){
     const lift=id==='spirits'?k*72*(1-v):Math.sin(Math.PI*v)*(-35+40*k)
     draw(px+k*22*(1-u),py+lift,37,tilt*u)
    }
    break
  }
  if(offset>=0)impact(u)
 }
 c.restore()
}

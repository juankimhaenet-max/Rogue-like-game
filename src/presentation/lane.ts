import {animatePilot} from './runner'
import {encounter} from '../domain/encounter'
import {type Profile} from '../meta'
import {paintEnemies} from './enemyMotion'
import {laneSkill} from './laneSkill'
import './lane.css'

const tint=['#ff7644','#6cf7ff','#df9bff','#ff657f','#b3ff60','#ffd265']
const reduceScroll=matchMedia('(prefers-reduced-motion: reduce)')
const tracking=new WeakMap<HTMLElement,{distance:number,last:number,screen:number}>()
export function paintLane(panel:HTMLElement,s:Profile){
 const canvas=panel.querySelector<HTMLCanvasElement>('.battle-layer')
 if(!canvas)return
 const c=canvas.getContext('2d')!,f=encounter(s)
 const badge=panel.querySelector<HTMLElement>('.lane-skill')!,skill=f?.technique
 const visible=!!(skill&&f&&!f.retry&&f.g.t<=skill.ends)
 if(badge.hidden===visible)badge.hidden=!visible
 if(visible){
  const charging=skill.phase(f.g.t)<1
  const label=(charging?'시전 · ':'발동 · ')+skill.skill.name
  if(badge.textContent!==label){
   badge.dataset.state=charging?'charge':'fire'
   badge.textContent=label
  }
 }
 c.setTransform(2,0,0,2,0,0)
 c.clearRect(0,0,640,320)
 const mobs=panel.querySelector<HTMLElement>('.mobs')!
 const hp=panel.querySelector<HTMLElement>('.life-fill')!
 const pilot=panel.querySelector<HTMLElement>('.pilot-unit')!
 if(!f){pilot.classList.remove('animated');paintEnemies(mobs,undefined,0);delete pilot.dataset.shield;hp.style.width='100%';return}
 const {g,stage}=f
 hp.style.width=Math.max(0,g.hp/g.max*100)+'%'
 if(g.circuit.shield)pilot.dataset.shield=String(Math.ceil(g.circuit.shield))
 else delete pilot.dataset.shield
 const color=tint[f.gun%6]||stage.story[3]
 const camera=tracking.get(pilot)??{distance:0,last:0,screen:125}
 const travel=g.x>=camera.last?g.x-camera.last:g.x
 camera.distance+=travel
 camera.last=g.x
 camera.screen=Math.min(255,camera.screen+travel*.76)
 tracking.set(pilot,camera)
 const screen=camera.screen
 const x=screen-g.x,y=202
 pilot.style.left=(screen/6.4-16)+'%'
 animatePilot(pilot,f,camera.distance)
 const bg=panel.querySelector<HTMLElement>('.horizon')!
 bg.style.animation='none'
 const distance=reduceScroll.matches?0:(camera.distance-screen+125)/6.4
 bg.style.transform='translateX('+(-(distance*.21%200))+'%)'
 panel.querySelector<HTMLElement>('.trackway')!.style.setProperty('--road',-(distance%50)+'cqw')
 paintEnemies(mobs,f,x)
 function disc(a:number,b:number,r:number,fill:string){
  c.fillStyle=fill;c.beginPath();c.arc(x+a,y+b,r,0,Math.PI*2);c.fill()
 }
 function line(a:number,b:number,u:number,v:number,stroke:string,w:number){
  c.strokeStyle=stroke;c.lineWidth=w;c.beginPath();c.moveTo(x+a,y+b);c.lineTo(x+u,y+v);c.stroke()
 }
 c.lineCap='round'
 for(const z of g.zones){
  const rank=g.levels[z.kind]
  const hue=['','','','#bf82ff','#afff5f','#ffbf48'][z.kind]
  const radius=z.r
  disc(z.x,0,radius,hue+'33');c.strokeStyle=hue;c.lineWidth=3;c.stroke()
  if(rank>=3)for(let j=0;j<(rank===5?8:4);j++){
   const theta=g.t*3+j*Math.PI/(rank===5?4:2)
   disc(z.x+Math.cos(theta)*radius,Math.sin(theta)*radius,5,rank===5?'#ffcf41':'white')
  }
  if(z.kind===5)line(z.x,-220,z.x,0,hue,z.time<.2?14:2)
  else disc(z.x,0,12,hue)
 }
 for(const p of g.shots){
  const rank=g.levels[0]
  line(p.x-(rank===5?62:rank>=3?42:26),p.y,p.x,p.y,rank===5?'#ffab23':color,10)
  disc(p.x,p.y,10,'#632835');disc(p.x,p.y,7,'#fff6dc')
  line(p.x-3,p.y-4,p.x+3,p.y+4,'#e05448',2)
 }
 for(const b of g.blades){
  c.save();c.translate(x+b.x,y+b.y);c.rotate(g.t*9)
  c.fillStyle=g.levels[1]>=5?'#ffcd41':g.levels[1]>=3?'#6dfaff':'#abffbf';c.strokeStyle='#152444';c.lineWidth=3
  c.beginPath();c.moveTo(-23,8);c.lineTo(-8,-6);c.lineTo(23,-8);c.lineTo(8,6);c.closePath();c.fill();c.stroke();c.restore()
 }
 for(const p of g.hostile){disc(p.x,p.y,12,'#ff3253');disc(p.x,p.y,6,'#fffdd9')}
 for(const p of g.fx){
  const a=Math.cos(p.a)*p.w/2,b=Math.sin(p.a)*p.w/2
  if(p.c===0xca93ff&&g.levels[2]>=3){
   line(p.x-a,p.y-b,p.x,p.y-18,'#ffdd66',5)
   line(p.x,p.y-18,p.x+a,p.y+b,'#ffdd66',5)
  }
  line(p.x-a,p.y-b,p.x+a,p.y+b,'#'+p.c.toString(16).padStart(6,'0'),6)
  line(p.x-a,p.y-b,p.x+a,p.y+b,'#ffffff',2)
 }
 for(let j=0;j<g.circuit.count;j++){const p=g.circuit.point(j);disc(p.x,p.y,13,'#4bffd4');disc(p.x,p.y,7,'#122044')}
 if(f.technique&&g.enemies.length&&!f.retry)laneSkill(c,f.technique,g.t,screen,x+g.enemies[0].x,reduceScroll.matches)
 c.font='26px "Black Han Sans", sans-serif';c.textAlign='center'
 for(const hit of f.numbers){
  if(hit.life>.38){
   const r=(.52-hit.life)*200
   for(let i=0;i<7;i++){const a=i*.898;line(hit.x+r*Math.cos(a),r*Math.sin(a),hit.x+(r+14)*Math.cos(a),(r+14)*Math.sin(a),i%2?"#fff":"#ffbb29",5)}
  }
  const px=x+hit.x-15,py=y-24-(.52-hit.life)*115
  c.lineWidth=5;c.strokeStyle='#15233b';c.fillStyle='#ffe566'
  c.strokeText(String(hit.value),px,py);c.fillText(String(hit.value),px,py)
 }
}

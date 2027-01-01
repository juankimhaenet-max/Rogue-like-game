import {moveMark} from './skillMarks'
import {laneMotion} from './laneMotion'
import {paintAttacks,paintDamage,street} from './laneEffects'
import {animatePilot} from './runner'
import {encounter,type Encounter} from '../domain/encounter'
import type {Profile} from '../meta'
import {paintEnemies} from './enemyMotion'
import {laneSkill} from './laneSkill'
import {showRelicSignal} from './relicSignal'
import './lane.css'
import {weaponSound} from './audio'
const played=new WeakMap<Encounter,number>()

const reduceScroll=matchMedia('(prefers-reduced-motion: reduce)')
const tracking=new WeakMap<HTMLElement,{distance:number,last:number,screen:number,shown?:number}>()
const lastFrame=new WeakMap<HTMLCanvasElement,{fight:Encounter,until?:number}>()
// The model can already have moved on when the hero defeats the last enemy.
// Hold the impact for a few display frames without pausing rewards or the next fight.
function visibleFight(canvas:HTMLCanvasElement,s:Profile){
 const next=encounter(s),prev=lastFrame.get(canvas)
 if(prev?.fight===next)return next
 const old=prev?.fight
 if(prev&&old&&old.g.kills===old.goal&&old.stage.n===s.run.cleared&&old.g.hero===s.run.pilot&&
    old.g.circuit.profile===s&&!reduceScroll.matches){
  const now=performance.now()
  prev.until??=now+(old.stage.boss?100:65)
  if(now<prev.until)return old
 }
 if(next)lastFrame.set(canvas,{fight:next})
 else lastFrame.delete(canvas)
 return next
}
export function paintLane(panel:HTMLElement,s:Profile){
 const canvas=panel.querySelector<HTMLCanvasElement>('.battle-layer')
 if(!canvas)return
 const c=canvas.getContext('2d')!,f=visibleFight(canvas,s)
 const trails=panel.querySelector<HTMLCanvasElement>('.lane-trails')!.getContext('2d')!
 trails.setTransform(1,0,0,1,0,0)
 trails.clearRect(0,0,trails.canvas.width,trails.canvas.height)
 const burst=panel.querySelector<HTMLElement>('.pilot-skill')!
 const cast=f?.auto.latest,slot=cast&&f&&cast.at>f.g.signature.burstAt?cast.slot:0
 const active=!!(f&&!f.retry&&f.g.t-(slot&&cast?cast.at:f.g.signature.burstAt)<.78)
 const signal=showRelicSignal(burst,f?.retry?undefined:f?.g)
 if(!signal&&burst.hidden===active)burst.hidden=!active
 if(!signal&&active&&f){
  const name=f.auto.kit[slot].name
  if(burst.textContent!==name){burst.dataset.hero=String(f.g.hero);burst.innerHTML=moveMark(f.auto.kit[slot].art)+name;burst.style.setProperty('--fx',f.auto.kit[slot].color)}
 }
 const badge=panel.querySelector<HTMLElement>('.lane-skill')!,skill=f?.technique
 const visible=!!(skill&&f&&f.g.enemies.length&&!f.retry&&f.g.t<=skill.ends)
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
 const {g}=f
 const hit=Math.max(g.signature.last,cast?.at??-1)
 if(!f.retry&&hit>=0&&hit!==played.get(f)&&g.t-hit<.13){
  played.set(f,hit)
  weaponSound(g.hero,true,hit===g.signature.burstAt||hit===cast?.at)
 }
 hp.style.width=Math.max(0,g.hp/g.max*100)+'%'
 if(g.circuit.shield)pilot.dataset.shield=String(Math.ceil(g.circuit.shield))
 else delete pilot.dataset.shield
 const camera=tracking.get(pilot)??{distance:0,last:0,screen:125}
 const travel=g.x>=camera.last?g.x-camera.last:g.x
 camera.distance+=travel
 camera.last=g.x
 camera.screen=Math.min(255,camera.screen+travel*.76)
 tracking.set(pilot,camera)
 // Project the actual reach into the space required by the character and weapon.
 const view=street(trails.canvas,pilot)
 const gap=Math.min(1,(camera.screen-125)/90)*Math.max(0,Math.min(178,view.scale*103)-f.reach)
 const screen=camera.screen-gap*.7
 const x=screen+gap-g.x,y=202
 if(camera.shown!==screen){
  camera.shown=screen
  pilot.style.left=(screen/6.4-16)+'%'
  pilot.parentElement!.style.setProperty('--speaker-x',screen/6.4+'cqw')
 }
 const pose=laneMotion(f,camera.distance,reduceScroll.matches)
 animatePilot(pilot,f,pose)
 const distance=reduceScroll.matches?0:(camera.distance-screen+125)/6.4
 panel.querySelector<HTMLElement>('.street-set .concert-place')?.style.setProperty('--travel',(-2+2*Math.cos(distance*.025)).toFixed(2)+'%')
 panel.querySelector<HTMLElement>('.trackway')!.style.setProperty('--road',-(distance%50)+'cqw')
 paintEnemies(mobs,f,x)
 function disc(a:number,b:number,r:number,fill:string){
  c.fillStyle=fill;c.beginPath();c.arc(x+a,y+b,r,0,Math.PI*2);c.fill()
 }
 c.lineCap='round'
 paintAttacks(trails,c,view,f,pose,x,gap)
 for(const p of g.hostile){
  const u=p.x-gap*Math.max(0,1-(p.x-g.x)/f.reach)
  disc(u,p.y,12,'#ff3253');disc(u,p.y,6,'#fffdd9')
 }
 if(f.technique&&g.enemies.length&&!f.retry)laneSkill(c,f.technique,g.t,screen,x+g.enemies[0].x,reduceScroll.matches)
 paintDamage(c,f,view,x,pose.reduced)
}

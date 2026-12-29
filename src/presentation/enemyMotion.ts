import type {Bot} from '../game'
import type {Encounter} from '../domain/encounter'
import {names,sprite} from './monsters'
import {perCut} from '../domain/outage'
import './enemyMotion.css'

type Actor={unit:HTMLDivElement,body:HTMLElement,bar:HTMLElement,title:HTMLElement,attack:number,hit:number}
const scenes=new WeakMap<HTMLElement,Map<Bot,Actor>>()
const reduced=matchMedia('(prefers-reduced-motion: reduce)')

function spawn(root:HTMLElement,f:Encounter,e:Bot){
 const {stage}=f,unit=document.createElement('div')
 unit.className='unit foe'
 unit.dataset.size=stage.boss?'boss':'normal'
 if(f.cuts){
  unit.dataset.cuts=String(f.cuts)
  unit.style.setProperty('--missing',f.cuts*perCut+'%')
 }
 unit.dataset.step=stage.boss?'heavy':['scuttle','flutter','hover'][e.id]
 unit.style.height=(stage.boss?33:21+e.id*2)+'%'
 unit.innerHTML='<div class="foe-body"><div class="foe-shell">'+sprite(stage.chapter,stage.boss,stage.story[3])+'</div></div><div class="mob-hp"><div></div></div><b></b>'
 root.append(unit)
 return {unit,body:unit.querySelector<HTMLElement>('.foe-body')!,bar:unit.querySelector<HTMLElement>('.mob-hp div')!,title:unit.querySelector('b')!,attack:-1,hit:-1}
}

function defeat(actor:Actor){
 const {unit,body}=actor,big=unit.dataset.size==='boss'
 unit.dataset.motion='death'
 unit.removeAttribute('data-state')
 body.getAnimations().forEach(a=>a.cancel())
 const duration=reduced.matches?100:big?780:440
 const end=unit.animate([{opacity:1,offset:0},{opacity:1,offset:.56},{opacity:0}],{duration,fill:'forwards'})
 end.onfinish=end.oncancel=()=>unit.remove()
 if(reduced.matches)return
 const count=big?15:8
 for(let j=0;j<count;j++){
  const angle=j*2*Math.PI/count,r=(big?45:22)*(1+j%3*.22)
  const chip=document.createElement('i')
  unit.append(chip)
  const x=Math.cos(angle)*r,y=Math.sin(angle)*r
  chip.animate([{transform:'scale(0)'},{transform:'scale(1)',offset:.15},
   {transform:'translate('+x+'px,'+(y-16)+'px) rotate(145deg)',offset:.63},
   {transform:'translate('+x*1.25+'px,'+(y+13)+'px) rotate(280deg) scale(.2)'}],{duration,fill:'both'})
 }
}

// Keep each actor bound to its own bot even when another one dies or the stage changes.
export function paintEnemies(root:HTMLElement,f:Encounter|undefined,x:number){
 let scene=scenes.get(root)
 if(!scene){scene=new Map();scenes.set(root,scene)}
 for(const [e,actor] of scene){
  if(f?.motion.has(e)&&e.hp>0)continue
  if(e.hp<=0)defeat(actor)
  else actor.unit.remove()
  scene.delete(e)
 }
 if(!f)return
 const {g,stage}=f
 g.enemies.forEach((e,i)=>{
  let actor=scene.get(e)
  if(!actor){actor=spawn(root,f,e);scene.set(e,actor)}
  const {unit,body,title,bar}=actor,pose=f.motion.get(e)!
  const packed=i>0&&Math.abs(e.x-g.enemies[i-1].x)<100
  unit.style.left=(x+e.x+(packed?Math.min(3,i)*34:0))/6.4+'%'
  unit.style.bottom=packed?(i%2?26:18)+'%':''
  unit.style.zIndex=String(Math.max(1,20-i))
  const state=e.cold>g.t?'cold':e.burn>g.t?'burn':e.venom>g.t?'toxic':''
  if(unit.dataset.state!==state)unit.dataset.state=state
  if(actor.attack!==pose.attack){
   actor.attack=pose.attack
   if(!reduced.matches){
    const reach=stage.boss?'-32%':e.id===1?'-22%':'-65%'
    body.animate([{transform:'translateX('+reach+') rotate(-13deg) scale(1.15,.9)'},{transform:'translateX(9%) rotate(5deg)',offset:.72},{transform:'none'}],{duration:stage.boss?380:240,easing:'ease-out'})
   }
  }
  if(actor.hit!==pose.hit){
   actor.hit=pose.hit
   const shell=body.firstElementChild!
   shell.getAnimations().forEach(a=>a.cancel())
   shell.animate([{filter:'brightness(3)',transform:reduced.matches?'none':stage.boss?'translateX(7%) rotate(4deg)':'translate(20%,-12%) rotate(16deg) scale(.85,1.1)'},{filter:'brightness(1)',transform:'none'}],{duration:stage.boss?150:195,easing:'ease-out'})
  }
  const motion=g.t-pose.attack<(stage.boss?.38:.24)?'attack':pose.charging?'charge':pose.walking?'move':'idle'
  if(unit.dataset.motion!==motion)unit.dataset.motion=motion
  bar.style.width=Math.max(0,(100-f.cuts*perCut)*e.hp/e.max)+'%'
  // Keep the leading enemy's label inside the street as it enters from the right.
  const center=x+e.x
  const name=i||center>640?'':stage.boss?(stage.part===30?'':'정예 · ')+stage.story[1]:names[stage.chapter]
  if(name)title.style.translate=center>520?'min(0px, '+(99-center/6.4)+'cqw - 50%)':''
  if(title.textContent!==name)title.textContent=name
 })
}

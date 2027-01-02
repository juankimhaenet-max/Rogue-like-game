import {commonSkills,commonStrength} from '../domain/sharedSkills'
import {allCombos,commonRecipe} from '../domain/arsenal'
import {commonPattern} from '../domain/sharedCombat'
import {gearPortrait,enemyPortrait,spellMask,surgeField} from '../render'
import {lively} from './motion'
import type {Profile} from '../meta'

// Sample the real sortie renderer on a small target range. No Game instance,
// live enemies, combat timers or random numbers are used by the book.
export function sharedPreview(host:HTMLElement,s:Profile,h:number,id:number,run:boolean,branch=0){
 const skill=commonSkills[id],button=document.createElement('button')
 button.type='button'
 button.className='common-demo'
 button.style.setProperty('--spark',skill.color)
 const origin={x:id===1?262:143,y:141,t:0}
 const target={x:id===1?374:420,y:132}
 const offsets=[[80,-49],[86,53],[-70,-42],[-76,56],[136,4]]
 const enemies=[target,...offsets.map(([x,y])=>({x:x+target.x,y:y+target.y}))]
 const image=(src:string,x:number,y:number,role:string)=>
  '<img class="'+role+'" src="'+src+'" alt="" style="left:'+x/6.6+'%;top:'+y/2.5+'%">'
 button.innerHTML=image(gearPortrait(h),origin.x,origin.y,'range-hero')+
  enemies.map((pt,i)=>image(enemyPortrait((s.run.pilot+i%2)%3),pt.x,pt.y,i?'range-mob':'range-mob primary-target')).join('')+
  `<canvas width="990" height="375" aria-hidden="true"></canvas><span></span>
   <svg viewBox="0 0 28 28" aria-hidden="true"><path d="M6 11a9 9 0 1 1 .6 8M5 4v8h8" stroke="currentColor" stroke-width="3" fill="none" stroke-linejoin="round" stroke-linecap="round"/></svg>`
 host.querySelector('.move-facts')!.before(button)
 const canvas=button.querySelector('canvas')!,ctx=canvas.getContext('2d')!
 const label=button.querySelector('span')!
 const variants=[false,true].map(evolved=>commonPattern(origin,id,target,commonStrength(id,evolved?3:1),evolved?3:1,evolved?branch:-1,enemies))
 // Reuse the GPU masks. The CPU-side tints live only for this one preview.
 const tints=new Map<number,HTMLCanvasElement>()
 function blit(code:number,x:number,y:number,w:number,height=w,rgb=0xffffff,angle=0,alpha=1){
  if(!alpha||w<=0||height<=0)return
  let frame=spellMask(code)
  if(rgb!==0xffffff){
   const key=code*0x1000000+rgb
   if(!tints.has(key)){
    const icon=document.createElement('canvas')
    icon.width=icon.height=128
    const c=icon.getContext('2d')!
    c.drawImage(frame,0,0,128,128)
    c.globalCompositeOperation='multiply'
    c.fillStyle='#'+rgb.toString(16).padStart(6,'0')
    c.fillRect(0,0,128,128)
    c.globalCompositeOperation='destination-in'
    c.drawImage(frame,0,0,128,128)
    tints.set(key,icon)
   }
   frame=tints.get(key)!
  }
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha=Math.min(1,alpha)
  ctx.drawImage(frame,-w/2,-height/2,w,height);ctx.restore()
 }
 let frame=0,stage=-1
 function paint(index:number,time:number){
  if(stage!==index){
   stage=index
   const title=index?'진화 · '+allCombos[commonRecipe(id,branch)].name:'Lv.1 · '+skill.name
   label.textContent=title
   button.dataset.scene=index?'evolved':'base'
   button.setAttribute('aria-label',title+' 미리보기 · '+(lively()?'다시 재생':index?'기본 보기':'진화 보기'))
  }
  ctx.setTransform(1.5,0,0,1.5,0,0);ctx.clearRect(0,0,660,250)
  const {parts}=variants[index]
  for(const part of parts)surgeField.spell(part,time,1,false,parts.length,blit)
 }
 function play(auto=false){
  cancelAnimationFrame(frame)
  const showcase=branch===0?[.235,.26,.17,.244,.155,.178,.235,.182,.37,.251,.178,.18,.26,.172,.18,.315][id]:branch===1?.186:.225
  if(!lively()||!run&&auto){paint(auto||stage===0?1:0,auto||stage===0?showcase:.104);return}
  let start=performance.now()
  const loop=(t:number)=>{
   if(!button.isConnected)return
   const time=Math.max(0,t-start)/1360
   if(time>=1.86||!lively()){paint(1,showcase);return}
   paint(time<.86?0:1,time<.86?Math.min(time,.18):Math.min(time-.86,id===3?.51:.45))
   frame=requestAnimationFrame(loop)
  }
  loop(start)
 }
 button.onclick=()=>play()
 play(true)
}

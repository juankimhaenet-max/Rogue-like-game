import type {Profile} from '../meta'
import {autoKits} from '../domain/pilotGrowth'
import {autoHitInterval,autoWindup} from '../domain/autoSkills'
import {encoreDelay,sprayStep} from '../domain/signature'
import {atlas,paintBody} from './runner'
import {wardrobe} from './wardrobe'
import {sprite} from './monsters'
import {blend,clamp,ease,ready,strokes} from './pose'
import {chord,paintHit,paintMoves,paintShot,sweep} from './laneEffects'
import {lively} from './motion'

// The preview shares the pilot rig and cast painters. It owns no Game or timers
// from the player's active encounter. All coordinates use a 520 × 164 stage.
const width=520,height=164,foot=137,origin=104
export function movePreview(host:HTMLElement,s:Profile,h:number,slot:number,run:boolean){
 const kit=autoKits[h],v=kit[slot],look=wardrobe(s,h)
 const target=h===0?(slot===0?227:266):322
 const button=document.createElement('button')
 button.className='cast-preview'
 button.style.setProperty('--tone',v.color)
 button.setAttribute('aria-label',v.name+' 미리보기')
 button.innerHTML=`<div class="dummy" style="left:${target*100/width}%" aria-hidden="true">${sprite(Math.min(9,Math.floor(s.run.cleared/30)),false,'#d97cfe')}</div>
  <canvas width="1040" height="328" aria-hidden="true"></canvas>
  <div class="preview-label">스킬 미리보기</div><div class="replay" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 10a8 8 0 1 1 1.2 7M4 3v7h7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></div>`
 host.querySelector('.move-facts')!.before(button)
 const dummy=button.querySelector<HTMLElement>('.dummy')!
 const canvas=button.querySelector('canvas')!,over=document.createElement('canvas')
 over.width=canvas.width;over.height=canvas.height
 const b=canvas.getContext('2d')!,c=over.getContext('2d')!
 const full=slot===0||slot===5,[load,hit,finish]=strokes[h][full?2:slot===2?1:0]
 const interval=slot?autoHitInterval:encoreDelay
 const impact=slot?autoWindup(h):h===1?.27:.045
 const preview={g:{t:0,hero:h,x:origin},auto:{kit,recent:[{slot,at:0,impact,x:target,origin,hits:0,power:0}]}}
 const delay=.43,length=delay+impact+(v.hits-1)*interval+1
 let frame=0
 function draw(time:number){
  const age=time-delay,elapsed=age-impact
  const wind=ease((age+.32)/.27)
  const force=wind*(1-ease((age-.15)/.38))
  const axe=blend(load,hit,ease((age+.09)/.12))
  const pose=blend(ready[h],blend(axe,finish,ease((age-.04)/.14)),force)
  const latest=elapsed-Math.min(v.hits-1,Math.floor(Math.max(0,elapsed)/interval))*interval
  const kick=latest>=0?1-ease(latest/.28):0
  const step=force*(h===0?26:9)*ease((age+.13)/.14)
  for(const ctx of [b,c]){
   ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,width,height)
   ctx.lineJoin=ctx.lineCap='round';ctx.save();ctx.translate(0,foot-36)
  }
  if(age>=0){
   preview.g.t=age
   if(slot)paintMoves(b,c,preview,36,1,0,false)
   else{
    const cast={x:target,y:0,angle:0,r:110,life:.48,born:0,rank:3,full:true}
    if(h===2){
     if(age<cast.life)chord(b,c,{...cast,kind:'chord',origin:{x:origin,y:0}},age,true,36,1,false,0)
     if(age>=interval&&age<interval+cast.life)chord(b,c,{...cast,kind:'echo'},age-interval,true,36,1,false,0)
    }else{
     if(age<.36)sweep(b,c,{...cast,x:origin+step,life:.36,kind:h?'stroke':'smash'},age,97,false,1,false)
     if(h===1&&elapsed<.29){
      const tip=origin+65
      for(let i=-2;i<=2;i++){
       const angle=i*sprayStep,x=tip+(target-tip)*age/impact
       const y=(x-tip)*Math.tan(angle)*.73
       if(elapsed<0)paintShot(c,x,y,angle,(i+3)%3,false)
       else if(!i)paintHit(b,c,{...cast,life:.29,kind:'paint',rank:0,r:44},elapsed,1,false)
      }
     }
    }
   }
  }
  b.restore();c.restore()
  b.save()
  b.translate(origin+step,foot)
  b.fillStyle='#09071e96';b.beginPath();b.ellipse(0,0,47,6,0,0,2*Math.PI);b.fill()
  if(atlas.naturalWidth)paintBody(b,h,look,{part:h,pose,wind:age<0?wind:0,force,motion:age<0?'windup':'strike',age:age<0?Infinity:age,full,reverse:false,step:0,stride:0,run:0,kick:0,reduced:false},time,full&&force>.2,s.identity.effects[h])
  b.restore()
  b.drawImage(over,0,0,width,height)
  dummy.style.transform='translate('+(-50+kick*29)+'%,'+(-kick*13)+'%) rotate('+kick*19+'deg)'
  dummy.style.filter=kick>.02?'brightness('+(1+kick*1.6)+')':''
 }
 function replay(animate:boolean){
  cancelAnimationFrame(frame)
  if(!button.isConnected)return
  if(!lively()||!animate){draw(lively()?length:delay+impact+.08);return}
  const start=performance.now()
  function tick(now:number){
   if(!button.isConnected)return
   if(!lively()){draw(delay+impact+.08);return}
   const time=clamp((now-start)/(length*1120))*length
   draw(time)
   if(time<length)frame=requestAnimationFrame(tick)
  }
  tick(start)
 }
 const sync=()=>{button.disabled=document.documentElement.dataset.rushMotion==='quiet'}
 sync()
 button.addEventListener('rushmotionchange',()=>{
  sync()
  if(atlas.naturalWidth)replay(false)
 })
 button.onclick=()=>replay(true)
 if(atlas.naturalWidth)replay(run)
 else atlas.addEventListener('load',()=>replay(run),{once:true})
}

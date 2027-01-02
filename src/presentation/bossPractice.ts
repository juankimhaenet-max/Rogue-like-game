import {duel as duelRules,pressure} from '../data/sortieBoss.json'
import {breakChapters,BreakTask} from '../domain/bossDuel'
import {guardianMoves,moveTier,dodgeHint,feedbackSlot,GuardianBrain,type Cast} from '../domain/bossSkills'
import {canCounter,prediction} from '../domain/sortieBoss'
import {rules,difficulties} from '../domain/campaign'
import {grid} from '../domain/powerGrid'
import {begin,bossField,draw,end} from '../render'
import {skillIcon} from './skillArt'
import {openDetail} from './dock'

// Use a single, isolated cast. Practice owns neither a profile nor a reward ledger.
export function practice(chapter:number,index:number,pilot:number,difficulty:number,initial?:Cast){
 const list=guardianMoves[chapter],trial=breakChapters[chapter]
 const feedback=list.length+1
 const showCounter=canCounter(chapter,difficulty)||index===feedbackSlot
 if(index===feedbackSlot)index=feedback
 const exercises=showCounter?[...list,trial,pressure.counter]:[...list,trial]
 const dialog=document.createElement('dialog')
 dialog.className='boss-practice'
 dialog.setAttribute('aria-label','보스 회피 연습')
 dialog.style.setProperty('--tint',grid.stations[chapter].color)
 dialog.innerHTML='<div class="trial-title">'+skillIcon(chapter)+'<div><div class="trial-chapter">회피 연습　·　'+(chapter+1)+'장</div>'+rules.chapters[chapter][1]+'</div><button aria-label="연습 닫기">×</button></div>'+
  '<div class="trial-skills">'+exercises.map((s,k)=>'<button data-drill="'+k+'">'+s.name+'</button>').join('')+'</div>'+
  '<div class="trial-arena"><div class="trial-state"></div><i hidden></i></div>'+
  '<div class="trial-limit"><div></div></div><div class="trial-hint"></div>'+
  '<div class="trial-actions"><button>일반</button><button>폭주</button><button>다시 연습</button></div>'+
  '<div class="trial-help">전투 화면을 드래그하거나 방향키로 피하세요</div>'
 const find=(q:string)=>dialog.querySelector<HTMLElement>(q)!
 const arena=find('.trial-arena'),status=find('.trial-state'),hint=find('.trial-hint'),pad=find('i'),bar=find('.trial-limit div')
 const close=find('.trial-title button')
 const drills=[...dialog.querySelectorAll<HTMLButtonElement>('[data-drill]')]
 const [normal,rage,restart]=dialog.querySelectorAll<HTMLButtonElement>('.trial-actions button')
 let task:BreakTask|undefined
 const tier=()=>index>=list.length?difficulty:Math.max(difficulty,moveTier(index))
 const lead=prediction(chapter,difficulty)
 let predict=!!(initial?.led&&lead.leadEvery)
 if(lead.leadEvery){
  const aim=document.createElement('button')
  aim.textContent='예측'
  aim.setAttribute('aria-pressed',String(predict))
  aim.onclick=()=>{predict=!predict;aim.setAttribute('aria-pressed',String(predict));reset()}
  restart.before(aim)
 }
 const surface=document.querySelector('main')!,canvas=surface.querySelector('canvas')!
 document.body.append(dialog)
 openDetail(dialog)
 // Borrow the live renderer while the guide is open. No second WebGL context or readback.
 arena.prepend(canvas)
 let boss={x:224,y:0,hp:100,max:100,id:10},hero={x:0,y:0},brain=new GuardianBrain(chapter)
 let time=0,hits=0,lastHit=-1,over=Infinity,frame=0,last=performance.now(),bank=0
 const keys=new Set<string>()
 let origin:{x:number,y:number,id:number}|undefined
 let dx=0,dy=0
 function release(){origin=undefined;pad.hidden=true;pad.style.transform='';dx=dy=0}
 function reset(j=index,angry=boss.hp===50){
  release()
  const changed=index!==j
  index=j
  task=j===list.length?new BreakTask(chapter,0,{x:0,y:0}):undefined
  dialog.dataset.trial=task?'break':j===feedback?'feedback':'attack'
  find('.trial-chapter').textContent=(task?'기믹 연습':difficulties[tier()].name+' · 회피 연습')+'　·　'+(chapter+1)+'장'
  find('.trial-help').textContent=task?'드래그로 표식을 밟아 보세요 · 성공 시 보스 체력 −'+duelRules.fracture+'%':
   j===feedback?'약점 공략 실패 시 이동 방향으로 역류해요':'화면을 드래그하거나 방향키로 피하세요'
  boss={x:224,y:0,hp:angry?50:100,max:100,id:10}
  hero={x:0,y:0};brain=new GuardianBrain(chapter,predict?1:0,lead.lockRadius,tier());brain.index=index
  time=hits=bank=0;lastHit=-1;over=Infinity
  drills.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
  normal.setAttribute('aria-pressed',String(!angry));rage.setAttribute('aria-pressed',String(angry))
  if(changed||!frame)drills[index].scrollIntoView({block:'nearest',inline:'center'})
 }
 close.onclick=()=>dialog.close()
 drills.forEach((button,j)=>button.onclick=()=>reset(j))
 normal.onclick=()=>reset(index,false)
 rage.onclick=()=>reset(index,true)
 restart.onclick=()=>reset()
 arena.onpointerdown=e=>{
  if(origin)return
  arena.setPointerCapture(e.pointerId)
  const r=arena.getBoundingClientRect()
  origin={x:e.clientX,y:e.clientY,id:e.pointerId}
  pad.style.left=e.clientX-r.left+'px';pad.style.top=e.clientY-r.top+'px';pad.hidden=false
 }
 arena.onpointermove=e=>{
  if(!origin||origin.id!==e.pointerId)return
  dx=e.clientX-origin.x;dy=e.clientY-origin.y
  const scale=15/Math.max(15,Math.hypot(dx,dy))
  pad.style.transform='translate('+dx*scale+'px,'+dy*scale+'px)'
 }
 arena.onpointercancel=arena.onpointerup=arena.onlostpointercapture=e=>{
  if(origin?.id===e.pointerId)release()
 }
 dialog.onkeydown=e=>{
  e.stopPropagation()
  if(e.code.startsWith('Arrow'))e.preventDefault()
  keys.add(e.code)
 }
 dialog.onkeyup=e=>keys.delete(e.code)
 const clear=()=>{release();keys.clear();last=performance.now()}
 window.addEventListener('blur',clear)
 document.addEventListener('visibilitychange',clear)
 const held=(a:string,b:string)=>Number(keys.has('Key'+a)||keys.has('Arrow'+b))
 const dt=1/60
 function tick(){
  time+=dt
  if(time>=over){if(time>=over+1.35)reset();return}
  const drag=Math.hypot(dx,dy)>5
  const v={x:drag?dx:held('D','Right')-held('A','Left'),y:drag?dy:held('S','Down')-held('W','Up')}
  const step=195*dt/(Math.hypot(v.x,v.y)||1)
  hero.x+=v.x*step;hero.y+=v.y*step
  if(task){
   const result=task.tick(time,hero,dt)
   if(result){over=time;hits=Number(result==='miss')}
   return
  }
  const velocity={x:v.x*step/dt,y:v.y*step/dt}
  if(index===feedback&&time>=.24&&!brain.cast)brain.feedback(boss,hero,velocity,time,()=>{})
  const canCast=index!==feedback&&time>=.24&&brain.index===index&&(!predict||!!(v.x||v.y))
  brain.tick(boss,hero,velocity,time,canCast,()=>{hits++;lastHit=time},()=>{},index)
  const c=brain.cast
  if(c)over=c.started+c.ends
 }
 function paint(){
  const c=brain.cast,done=time>=over,age=c?time-c.started:0
  const state=task?(done?(hits?'시간 초과':'약점 노출!'):(task.leftAt-time).toFixed(1)+'초'):done?(hits?'피격 '+hits+'회':'회피 성공'):c&&age>=c.wind?'발동':c?'시전 '+(c.wind-age).toFixed(1)+'초':'준비'
  if(status.textContent!==state)status.textContent=state
  const result=done?(hits?'hit':'safe'):time-lastHit<.34?'hit':'casting'
  if(arena.dataset.result!==result)arena.dataset.result=result
  const tip=task?task.hint:c?dodgeHint(c,time):index===feedback?pressure.counter.hint:predict?'움직여서 조준 유도 · 경고가 뜨면 꺾기':list[index].hint
  if(hint.textContent!==tip)hint.textContent=tip
  bar.style.transform='scaleX('+(done?0:task?(task.leftAt-time)/trial.seconds:!c?0:age<c.wind?age/c.wind:(c.ends-age)/(c.ends-c.wind))+')'
  begin(hero.x,hero.y,chapter)
  if(c&&!done)bossField.ground(c,time)
  bossField.actor(boss,137,0xffffff,time,hero.x,done?undefined:c)
  if(c&&!done)bossField.front(c,time)
  if(task&&!done)bossField.objective(task,hero,time,{width:640,height:566})
  else if(task&&done&&!hits)bossField.fracture(boss,time,1.35+over-time)
  if(!task)bossField.indicator(boss,hero,chapter,{width:640,height:680})
  draw(pilot?13+pilot:11,hero.x,hero.y,76,76,time-lastHit<.34?0xff6767:0xffffff)
  end()
 }
 function loop(now:number){
  if(!dialog.open)return
  frame=requestAnimationFrame(loop)
  if(document.hidden)return
  bank+=Math.min(.1,Math.max(0,(now-last)/1000));last=now
  if(bank<dt)return
  while(bank>=dt){bank-=dt;tick()}
  paint()
 }
 dialog.addEventListener('close',()=>{
  cancelAnimationFrame(frame)
  window.removeEventListener('blur',clear)
  document.removeEventListener('visibilitychange',clear)
  surface.prepend(canvas);dialog.remove()
 })
 reset(index,!!initial?.rage);paint();frame=requestAnimationFrame(loop)
}

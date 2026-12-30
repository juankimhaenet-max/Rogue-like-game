import {rewardMoment} from './celebrations'
import {icon} from '../lobby'
import {lobbyIcon,walletGem} from './lobbyArt'
import type {Profile} from '../meta'
import {lively,play,pop} from './motion'

type Point={x:number,y:number}
const main=document.querySelector('main')!
export const amber='#ffd443',aqua='#47f4ff',mint='#55ffd0',pink='#ff77c8'
export function spot(el:Element|null):Point|null{
 if(!el||!lively())return null
 const r=el.getBoundingClientRect(),m=main.getBoundingClientRect()
 if(!r.width||!r.height||r.bottom<m.top||r.top>m.bottom)return null
 return {x:r.left+r.width/2-m.left,y:r.top+r.height/2-m.top}
}

// One bounded, pointer-transparent surface per gesture. Never clone controls
// or their handlers. Rendering a receipt twice does not reproduce a reward.
function layer(type:string,tone:string,duration:number){
 // Repeated upgrades replace the previous amount instead of stacking labels.
 if(type==='boost')main.querySelector(':scope>.rush-cue[data-cue="'+type+'"]')?.remove()
 const previous=main.querySelectorAll(':scope>.rush-cue')
 if(previous.length>=3)previous[0].remove()
 const el=document.createElement('div')
 el.className='rush-cue'
 el.dataset.cue=type
 el.setAttribute('aria-hidden','true')
 el.style.setProperty('--tint',tone)
 main.append(el)
 const timer=window.setTimeout(()=>el.remove(),duration+100)
 const done=()=>{clearTimeout(timer);el.remove()}
 const fade=play(el,[{opacity:1,offset:0},{opacity:1,offset:.87},{opacity:0}],duration,0,'linear')
 if(fade){fade.onfinish=done;fade.oncancel=done}
 return el
}
function piece(box:HTMLElement,kind:string,p:Point){
 const el=document.createElement('div')
 el.className=kind
 el.style.left=p.x+'px';el.style.top=p.y+'px'
 box.append(el)
 return el
}

function sparks(box:HTMLElement,origin:Point,power:number,delay=0){
 const flash=piece(box,'rush-flash',origin)
 play(flash,[{opacity:0,scale:'.24'},{opacity:.9,offset:.24},{opacity:0,scale:String(power*1.18)}],400,delay)
 for(let k=0;k<6;k++){
  const a=(k+.17)*Math.PI/3,l=(k%2?37:51)*power
  const x=Math.cos(a)*l,y=Math.sin(a)*l
  const shard=piece(box,k%2?'rush-spark':'rush-sliver',origin)
  const start=k%2?-30:a*180/Math.PI
  play(shard,[
   {opacity:0,transform:'translate('+x*.32+'px,'+y*.32+'px) rotate('+start+'deg) scale(.35)'},
   {opacity:1,offset:.27,transform:'translate('+x*.68+'px,'+y*.68+'px) rotate('+(start+(k%2?46:0))+'deg) scale(1)'},{opacity:1,offset:.57},
   {opacity:0,transform:'translate('+x+'px,'+y+'px) rotate('+(start+(k%2?100:0))+'deg) scale(.1)'}
  ],430+k*18,delay,'cubic-bezier(.12,.61,.38,1)')
 }
}
function note(box:HTMLElement,p:Point,label:string){
 const safe=main.clientWidth,half=Math.min(safe*.4,Math.max(47,label.length*7.6))
 const at=piece(box,'rush-readout',{x:Math.min(safe-half,Math.max(half,p.x)),y:Math.max(52,p.y-32)})
 at.textContent=label
 play(at,[{opacity:0,transform:'translateY(10px) scale(.72)'},
  {opacity:1,transform:'translateY(-2px) scale(1.08)',offset:.16},
  {opacity:1,transform:'translateY(-5px)',offset:.31},
  {opacity:1,transform:'translateY(-9px)',offset:.74},
  {opacity:0,transform:'translateY(-18px) scale(.96)'}],865,0,'ease-out')
}
export function celebrate(target:Element|null,text='',tone=mint){
 const from=spot(target)
 if(!from)return
 const box=layer('boost',tone,text?900:565)
 pop(target,1.1)
 sparks(box,from,1)
 if(text)note(box,from,text)
}

// Pre-sample a curved path, then let the compositor carry each token.
function toss(box:HTMLElement,art:string,start:Point,end:Point,side:number,delay:number,duration:number,kind=''){
 const token=piece(box,'rush-token '+kind,start)
 token.innerHTML=art
 const dx=end.x-start.x,dy=end.y-start.y
 const keys=Array.from({length:10},(_,i)=>{
  const u=i/9,arc=Math.sin(Math.PI*u)
  const x=dx*u+side*arc,y=dy*u-46*arc
  return {transform:'translate3d('+x+'px,'+y+'px,0) rotate('+(side*.62*arc)+'deg) scale('+(.64+.58*arc)+')',
   opacity:i===0||i===9?0:1}
 })
 play(token,keys,duration,delay,'cubic-bezier(.19,.62,.66,.96)')
}
const balances=(s:Profile)=>[s.gold,s.alloy,s.core,s.next]
const token=['gold','blue','red','box']
const tones=[amber,aqua,'#ff5778',mint]
export function rewardFrom(button:Element,s:Profile){
 const from=spot(button),before=balances(s)
 return (title:string,major=false)=>{
  if(!from||!lively())return
  const gains=balances(s).map((n,i)=>n-before[i])
  if(!gains.some(n=>n>0))return
  const labels=['G','다이아','레드','장비']
  const details=gains.flatMap((n,i)=>n>0?['+'+n.toLocaleString('ko-KR')+' '+labels[i]]:[])
  const summary=details.join(' · ')
  rewardMoment({key:'claim',title,size:major?2:1,detail:summary.length>26?details[0]+' 외 '+(details.length-1)+'종':summary})
  const box=layer('reward',amber,916)
  sparks(box,from,1.12)
  const art=[icon('coin'),walletGem,walletGem,lobbyIcon('bag')]
  let index=0
  gains.forEach((amount,i)=>{
   if(amount<=0)return
   const k=token[i],tab=main.querySelector('.wallet-line .pay-'+k+',.lobby-top .wallet-'+k)
   const dest=spot(tab)||spot(main.querySelector('.menu-art h2'))
   if(!dest)return
   const delay=66*index++
   const dir=from.x>main.clientWidth*.65?-1:1
   for(let n=0;n<(amount>1?2:1);n++)toss(box,art[i],from,dest,dir*(31+i*6-46*n),delay+n*62,535,'prize-'+k)
   pop(tab,1.14,delay+408)
   const label=piece(box,'gain-label',{x:Math.max(35,dest.x),y:dest.y+26})
   label.style.color=tones[i]
   label.textContent=(i===3?'장비 +':'+')+amount.toLocaleString('ko-KR')
   play(label,[{opacity:0,scale:'.5'},{opacity:1,scale:'1.08',offset:.28},{opacity:1,scale:'1',offset:.66},{opacity:0,translate:'0 -5px'}],490,delay+230,'ease-out')
  })
 }
}

export function chosenCard(from:Point|null,art:string,item:number|null,tone:string){
 if(!from||!art||!lively())return
 const deck=main.querySelector(item===null?'.hud-face':'.hud-items [data-item="'+item+'"]')
 const to=spot(deck)
 if(!to)return
 const box=layer('pick',tone,705)
 toss(box,art,from,to,from.x<to.x?-52:52,0,400,'pick-token')
 sparks(box,to,.64,315)
 pop(deck,1.06,300)
}

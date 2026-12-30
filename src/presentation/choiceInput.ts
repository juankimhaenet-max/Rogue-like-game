import type {Game} from '../game'

type LastPick={t:number,at:number,x:number,y:number}
const held=new WeakMap<Game,LastPick>()
export function protectChoices(cards:HTMLButtonElement[],g:Game){
 function accept(e:MouseEvent){
  const x=e.clientX,y=e.clientY,at=performance.now(),last=held.get(g)
  // Only a chain of drafts from the same pickup can share a game clock.
  if(last&&g.t===last.t&&at-last.at<260&&Math.hypot(x-last.x,y-last.y)<24)return false
  held.set(g,{x,y,t:g.t,at})
  return true
 }
 for(const card of cards){
  let down:PointerEvent|undefined
  card.onpointerdown=e=>{if(e.pointerType==='touch'&&e.isPrimary)down=e}
  card.onpointercancel=()=>{down=undefined}
  card.onpointerup=e=>{
   if(down?.pointerId!==e.pointerId)return
   const tap=Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)<12
   down=undefined
   e.preventDefault()
   if(tap&&accept(e))card.click()
  }
  card.addEventListener('click',e=>{
   // Keyboard and assistive clicks don't carry a physical screen position.
   if(e.detail===0)return
   if((e as PointerEvent).pointerType==='touch'||!accept(e)){
    e.preventDefault()
    e.stopImmediatePropagation()
   }
  },true)
 }
}

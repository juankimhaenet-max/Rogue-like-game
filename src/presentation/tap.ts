import {lively,play} from './motion'

// A click has survived the browser's scroll / pointer-cancel check. Never
// handle pointerdown or capture gestures on the combat canvas or a list.
export function installTapFeedback(){
 const bursts=new Set<HTMLElement>()
 window.addEventListener('resize',()=>{
  for(const flash of bursts)flash.remove()
  bursts.clear()
 },{passive:true})
 document.addEventListener('click',event=>{
  if(!lively()||!event.isTrusted||event.button!==0)return
  const key=event.target instanceof Element?event.target.closest<HTMLElement>('button,[role="button"],summary'):null
  if(!key||key.closest(':disabled,[aria-disabled="true"],[inert],[hidden],.archive-room,.training,aside,.pick'))return
  const modal=key.closest('dialog')
  if(!modal&&!key.closest('main'))return
  const rect=key.getBoundingClientRect()
  if(rect.width<1||rect.height<1)return
  const x=event.detail?event.clientX:rect.left+rect.width/2
  const y=event.detail?event.clientY:rect.top+rect.height/2
  // A native dialog has its own top layer. Its layout can also use zoom.
  const origin=modal?.getBoundingClientRect()
  const zoom=modal&&origin?origin.width/modal.offsetWidth:1
  const flash=document.createElement('i')
  flash.className='tap-glint'
  flash.setAttribute('aria-hidden','true')
  if(key.matches('nav button,.primary,.center-key,[data-claim]'))flash.style.setProperty('--flash','#fff18a')
  const size=Math.max(19,Math.min(33,rect.height*.74))/zoom
  // A click can replace a long dialog with a shorter tab before the animation
  // finishes. Clamp against the live padding box, never its old pixel height.
  const point=(v:number,scroll:number)=>`min(${Math.max(size*1.2,v)+scroll}px, 100% - 1.2em + ${scroll}px)`
  flash.style.left=origin&&modal?point((x-origin.left)/zoom-modal.clientLeft,modal.scrollLeft):x+'px'
  flash.style.top=origin&&modal?point((y-origin.top)/zoom-modal.clientTop,modal.scrollTop):y+'px'
  flash.style.fontSize=size+'px'
  if(bursts.size>=2){
   const first=bursts.values().next().value!
   first.remove();bursts.delete(first)
  }
  bursts.add(flash)
  ;(modal||document.body).append(flash)
  const cleanup=()=>{bursts.delete(flash);flash.remove()}
  const a=play(flash,[
   {opacity:0,transform:'translate(-50%,-50%) scale(.26) rotate(-18deg)'},
   {opacity:.95,transform:'translate(-50%,-50%) scale(.85) rotate(0deg)',offset:.2},
   {opacity:0,transform:'translate(-50%,-50%) scale(1.38) rotate(16deg)'}
  ],235,0,'ease-out')
  if(a){a.onfinish=cleanup;a.oncancel=cleanup}else cleanup()
 },{capture:true,passive:true})
}

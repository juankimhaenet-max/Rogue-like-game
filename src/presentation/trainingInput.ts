import {affordableLevel,trainingMax} from '../domain/training'
import type {Profile} from '../meta'

// The first batch waits for a deliberate hold. A short press always delegates to
// the same click handler as assistive technology. Never "catch up" missed ticks.
const firstDelay=480,interval=280
export const repeatSize=(ms:number)=>ms<1400?10:ms<2600?50:100
type Trigger=(i:number,count:number,held?:boolean)=>void

export function trainingInput(s:Profile,buy:Trigger){
 let busy=false
 return (button:HTMLButtonElement,i:number)=>{
  let held=false,started=0,timer=0,pointer=-1,keyboard='',ignoreClick=false
  let listeners:AbortController|undefined
  const finish=()=>{
   if(!listeners)return
   window.clearTimeout(timer)
   listeners.abort()
   listeners=undefined
   delete button.dataset.hold
   if(pointer>=0&&button.hasPointerCapture(pointer))button.releasePointerCapture(pointer)
   keyboard='';pointer=-1;busy=false
  }
  const active=()=>button.isConnected&&!button.disabled&&!document.hidden&&
   !button.closest('[inert],[hidden]')&&!document.querySelector('dialog:modal')
  const tick=()=>{
   ignoreClick=true
   if(!active())return finish()
   held=true
   const lv=s.up[i],step=repeatSize(performance.now()-started)
   const n=affordableLevel(i,lv,Math.min(s.gold,Number.MAX_SAFE_INTEGER))-lv
   if(n<=0)return finish()
   const amount=Math.min(n,step)
   buy(i,amount,true)
   if(!listeners||s.up[i]!==lv+amount||n<=step||s.up[i]>=trainingMax)return finish()
   button.dataset.hold=String(amount)
   timer=window.setTimeout(tick,interval)
  }
  function start(){
   if(busy||button.disabled)return false
   busy=true;held=ignoreClick=false
   started=performance.now()
   listeners=new AbortController()
   const options={signal:listeners.signal}
   const cancel=()=>{ignoreClick=true;finish()}
   window.addEventListener('blur',cancel,options)
   window.addEventListener('pagehide',cancel,options)
   document.addEventListener('visibilitychange',cancel,options)
   timer=window.setTimeout(tick,firstDelay)
   return true
  }
  button.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0||!start())return
   pointer=e.pointerId
   button.setPointerCapture(pointer)
  }
  button.onpointermove=e=>{
   if(e.pointerId!==pointer)return
   const box=button.getBoundingClientRect()
   if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom){
    ignoreClick=true;finish()
   }
  }
  button.onpointerup=e=>{if(e.pointerId===pointer)finish()}
  button.onpointercancel=button.onlostpointercapture=e=>{
   if(e.pointerId===pointer){ignoreClick=true;finish()}
  }
  button.oncontextmenu=e=>e.preventDefault()
  button.onkeydown=e=>{
   if(e.key!=='Enter'&&e.key!==' ')return
   e.preventDefault()
   if(!e.repeat&&start())keyboard=e.key
  }
  button.onkeyup=e=>{
   if(!keyboard||e.key!==keyboard)return
   e.preventDefault()
   const tap=!held&&active()
   finish()
   if(tap)buy(i,1)
  }
  button.onblur=()=>{if(keyboard)finish()}
  button.onclick=e=>{
   if(ignoreClick||busy){e.preventDefault();ignoreClick=false;return}
   buy(i,1)
  }
 }
}

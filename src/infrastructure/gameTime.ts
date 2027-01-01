// Standalone and local labs use their own clock. Hosted rewards only trust
// the same-origin clock, then elapsed monotonic time until the next sync.
export const localBuild=typeof location==='undefined'||location.protocol==='file:'||
 ['127.0.0.1','localhost','[::1]'].includes(location.hostname)
let linked=false
export function linkShop(value:boolean){linked=value}
export const mockEnabled=()=>localBuild&&!linked
let stamp=0,base=0,pending:Promise<boolean>|undefined
export function gameTime(){
 return localBuild?Date.now():stamp?stamp+Math.max(0,Math.floor(performance.now()-base)):0
}
export function syncGameTime(){
 if(localBuild)return Promise.resolve(true)
 if(pending)return pending
 const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),2600)
 pending=fetch('/api/time',{cache:'no-store',signal:ac.signal,credentials:'omit'})
  .then(async r=>{
   if(!r.ok)return false
   const time=(await r.json()).now
   if(!Number.isSafeInteger(time)||time<Date.UTC(2020,0,1))return false
   stamp=Math.max(time,gameTime())
   base=performance.now()
   return true
  }).catch(()=>false).finally(()=>{clearTimeout(timer);pending=undefined})
 return pending
}

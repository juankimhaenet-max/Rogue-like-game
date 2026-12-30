// Reproducible gameplay samples. Fixed movement and input are not human win rates.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
const code=await build({stdin:{contents:['game','meta','domain/encounter','application/expedition','domain/training','domain/arsenal'].map(f=>"export * from './src/"+f+"'").join(';'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
let seed=1
Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
new Function('module','require',code.outputFiles[0].text)(mod,()=>({}))
const m=mod.exports
const option=(key,def)=>process.env[key]?.split(',').map(Number)??def
const samples=Number(process.env.SAMPLES||3)
const heroes=option('HEROES',[0,1,2]),tiers=option('GEAR',[-1,0,5])
const stage=Number(process.env.STAGE||1),orbit=Number(process.env.ORBIT||.6)
const round=n=>Math.round(n*10)/10
const avg=a=>a.length?round(a.reduce((x,y)=>x+y,0)/a.length):null
function profile(hero,upgrade){
 const s=m.initial()
 s.characters=m.heroes.map(h=>h.name)
 if(process.env.CREW)s.crew[hero]={lv:Number(process.env.CREW),star:4,awake:1}
 s.run.pilot=hero
 s.seconds=Number(process.env.PLAYED||0)
 s.run.difficulty=Number(process.env.DIFFICULTY||0)
 s.run.cleared=stage-1
 s.run.best=s.run.difficulty*300+s.run.cleared
 if(upgrade>=0)for(let i=0;i<8;i++){
  const g=m.give(s,i*6+(i+1)%6,Number(process.env.RANK||0))
  g.lv=upgrade;s.load[i]=g.uid
 }
 return s
}
function play(hero,upgrade,n){
 seed=n+42
 const s=profile(hero,upgrade)
 const g=new m.Game(s.up,()=>{},hero,0,s)
 let lastChoice=0,longestGap=0
 let minHealth=1
 let cleared=0,maxWave=0,hits=0,close=0,kills30=0,kills120=0,last=0,hp=g.hp,casts=0,prev,at=0,skills=new Set()
 for(let frame=1;frame<=420*60+1&&g.hp>0&&!g.won&&!g.timedOut;frame++){
  let x=Math.cos(orbit*g.t),y=Math.sin(orbit*g.t)
  const r=g.relay
  if(process.env.HOLD){x=y=0}
  else if(!process.env.SKIP_POWER&&r&&g.t>=r.start-1){
   x=r.escape?200:r.x-g.x;y=r.escape?0:r.y-g.y
   if(x*x+y*y<144)x=y=0
  }else if(process.env.ROUTE){
   const route=g.power.route
   const choice=route&&process.env.ROUTE[route.slot]
   const node=g.power.finish||(route&&g.t>=route.start&&(
    route.returning?route.center:choice==='A'?route.attack:choice==='S'?route.shield:null))
   if(node){x=node.x-g.x;y=node.y-g.y}
  }
  if(process.env.DODGE_TRACE&&g.trace.mark&&!g.trace.mark.resolved&&g.t-g.trace.mark.born>.4){
   const a=g.trace.mark
   if(Math.hypot(g.x-a.x,g.y-a.y)<168){x=g.x-a.x;y=g.y-a.y}
  }
  g.tick(1/60,x,y)
  if(g.hp<hp-.01)hits++
  hp=g.hp;minHealth=Math.min(minHealth,Math.max(0,g.hp/g.max))
  if(g.t<=300)longestGap=Math.max(longestGap,g.t-lastChoice)
  if(g.choices.length){
   lastChoice=g.t
   for(const id of g.choices)if(id>=m.skillOffset)skills.add(id)
   g.choose(g.choices[0])
  }
  if(frame===1800)kills30=g.kills
  if(frame===7200)kills120=g.kills
  if(frame%30===0&&frame<=18000){
   if(g.enemies.some(e=>(e.x-g.x)**2+(e.y-g.y)**2<125**2))close++
   maxWave=Math.max(maxWave,g.kills-last);last=g.kills
  }
  if(g.t>=300){
   if(!at)at=g.t
   const cast=g.boss?.guardian?.cast
   if(cast&&cast!==prev){casts++;prev=cast}
  }
  if(frame===18000)cleared=1
 }
 assert(Number.isFinite(g.hp))
 return {hero,upgrade,trace:g.trace.fired,dodged:g.trace.avoided,stunned:g.trace.stunned,contacts:g.circuit.contacts,covered:round(g.circuit.absorbed),taken:round(g.circuit.lost),minHealth:round(100*minHealth),longestGap:round(longestGap),seed:42+n,t:round(g.t),won:g.won,cleared,hits,lv:g.lv,kills:g.kills,kills30,kills120,close,maxWave,cuts:g.relayCount,routes:g.power.count,finish:Number(g.power.fired),casts,ttk:g.won?round(g.t-at):null,skills:skills.size}
}
if(!process.env.IDLE_ONLY)for(const upgrade of tiers)for(const hero of heroes){
 const runs=Array.from({length:samples},(_,n)=>play(hero,upgrade,n))
 if(process.env.RAW)for(const row of runs)console.log(JSON.stringify(row))
 else console.log(JSON.stringify({hero,upgrade,samples,wins:runs.filter(r=>r.won).length,boss:runs.filter(r=>r.cleared).length,finishes:runs.filter(r=>r.finish).length,...Object.fromEntries(['t','lv','kills','kills30','kills120','trace','dodged','stunned','contacts','covered','taken','minHealth','maxWave','hits','close','cuts','routes','casts','ttk','skills','longestGap'].map(k=>[k,avg(runs.map(r=>r[k]).filter(n=>n!=null))]))}))
}
for(const hero of heroes){
 seed=42
 const s=profile(hero,-1)
 let last=s.run.cleared,firstBuy=0,stuck=0
 const times=[]
 for(let tick=1;tick<=1800;tick++){
  m.advance(s,.1)
  if(!firstBuy&&s.gold>=m.quote(0,1,0).price)firstBuy=round(tick/10)
  if(s.run.cleared>last){
   last=s.run.cleared;times.push(round(tick/10))
   if(times.length===10)break
  }
  if(s.run.stuck){stuck=last+1;break}
 }
 console.log(JSON.stringify({idle:hero,times,firstBuy,stuck,gold:s.gold}))
}

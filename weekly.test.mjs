import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
const code=await build({stdin:{contents:['game','meta','domain/weekly','domain/weeklyCourse','application/weekly','application/sortie','infrastructure/profileCodec'].map(f=>"export * from './src/"+f+"'").join(';'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
new Function('module','require',code.outputFiles[0].text)(mod,()=>({}))
const m=mod.exports,now=Date.parse('2026-12-27T15:00:00Z'),week=m.weekOf(now)
assert.equal(m.weekOf(now-1),week-1)
assert.equal(m.weekOf(now+604800000),week+1)
assert.equal(m.nextMonday(week),now+604800000)
assert.equal(new Set(Array.from({length:30},(_,i)=>JSON.stringify([m.layout(week+i).chapter,m.layout(week+i).pattern]))).size,30)
const saved=s=>m.migrate(m.encode(s))
let s=m.initial()
assert.equal(m.enterWeekly(s,0,0,()=>{}),undefined)
s.core=40
const left=m.give(s,0,7),right=m.give(s,0,7)
assert(!s.weekly.unlocked)
assert(!m.consume(s,[left,right]))
s.gold=685000
assert(m.consume(s,[left,right]));assert.equal(s.gold,0)
assert(s.weekly.unlocked)
const legacy=JSON.parse(m.encode(s));delete legacy.weekly
assert(m.migrate(JSON.stringify(legacy)).weekly.unlocked)
assert(m.dismantle(s,[s.bag[0]]))
s=saved(s)
assert(s.weekly.unlocked)
assert.equal(m.enterWeekly(s,0,1,()=>{}),undefined)
assert.equal(m.enterWeekly(s,1,0,()=>{}),undefined)
const again=()=>m.enterWeekly(s,0,0,()=>{},now)
const quit=again()
assert(!m.finishWeekly(s,quit))
for(let i=0;i<8;i++){
 s.smith.levels[i]=45
 s.load[i]=m.give(s,i*6+(i+1)%6,8).uid
}
s.crew[0]={lv:20,star:4,awake:1}
s.run.peak=15000
s.run.cleared=s.run.best=14
s=saved(s) // Includes the first unlocked tactical track.
const prior=m.encode({...s,weekly:null})
const play=()=>{
 const g=again(),path=[]
 let angle=0
 for(let i=0;i<5400&&g.hp>0;i++){
  let x=Math.cos(.67*g.t+angle),y=Math.sin(.67*g.t+angle)
  const r=g.relay,a=g.trace.mark
  if(r&&g.t>=r.start-1.2){
   x=r.escape?200:r.x-g.x;y=r.escape?0:r.y-g.y
   if(x*x+y*y<144)x=y=0
  }else if(a&&!a.resolved&&g.t-a.born>.3){
   x=g.x-a.x;y=g.y-a.y;angle=Math.atan2(y,x)-.67*g.t
  }
  g.tick(1/60,x,y)
  assert(!g.choices.length)
  if(i%300===0)path.push([g.t,g.hp,g.enemies.map(e=>[e.id,e.x,e.y,e.hp])])
 }
 assert.equal(g.t,90)
 assert(g.timedOut)
 assert.equal(g.trace.fired,6)
 assert.equal(g.trace.avoided,6)
 assert.equal(g.relayCount,3)
 assert.equal(g.mythicDrops.length,0)
 assert.equal(g.powerTarget,null)
 assert(!m.checkpoint(s,g))
 assert(!m.settleSortie(s,g))
 return {g,path}
}
const first=play()
const receipt=m.finishWeekly(s,first.g)
assert(receipt.improved&&receipt.badge&&receipt.opened)
assert.equal(s.weekly.access,1)
assert(!m.finishWeekly(s,first.g))
s=saved(s)
const repeat=play()
assert.deepEqual(first.path,repeat.path)
assert(!m.finishWeekly(s,repeat.g).improved)
assert.equal(m.encode({...s,weekly:null}),prior)
const record=m.records(s.weekly,week)[0][0]
assert.equal(record.points,receipt.card.points)
assert.equal(m.records(s.weekly,week+1)[0][0],null)
for(let i=1;i<=2;i++)m.register(s.weekly,week,i,0,record)
m.register(s.weekly,week,2,0,record)
assert.equal(s.weekly.trios,1)
assert.deepEqual(s.weekly.stamps,[1,1,1])
m.register(s.weekly,week+1,1,1,record)
s=saved(s)
assert.equal(s.weekly.access,2)
assert.equal(s.weekly.careers[1].badge,2)
assert.deepEqual(s.weekly.stamps,[0,2,0])
assert.equal(m.records(s.weekly,week)[0][0].points,record.points)
assert.equal(m.records(s.weekly,week+1)[0][0],null)
assert.equal(s.weekly.trios,1)
assert.equal(m.score({...record,health:1000,quick:900}).points,10000)
assert(!m.qualifies({...record,avoided:2}))
assert(!m.qualifies({...record,cuts:1}))
assert(!m.qualifies({...record,cleared:false}))
console.log('PASS weekly · fusion gate, migration, 90 seconds, 6 traces, fixed waves, isolated save, badges, rollover and replay')

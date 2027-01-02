// Deterministic simulation of the actual field, the 80 telegraphs and all ten
// movement objectives. Practice and the live fight share the same strike data.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const {build}=createRequire(require.resolve('vite'))('esbuild')
const entries=['game','meta','run','domain/bossDuel','domain/bossSkills','domain/clearTimes','domain/sortieBoss']
const bundle=await build({stdin:{contents:entries.map(n=>"export * from './src/"+n+"'").join(';'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
new Function('module','require',bundle.outputFiles[0].text)(mod,()=>({}))
const {Game,initial,BossDuel,BreakTask,GuardianBrain,guardianMoves,movesAt,moveTier,restoreTimes}=mod.exports
const dt=1/60,noop=()=>{},p={x:0,y:0}
const make=(d=0,c=0,part=30)=>{
 const s=initial()
 Object.assign(s.run,{cleared:c*30+part-1,best:d*300+c*30+part-1,difficulty:d})
 return new Game(s.up,noop,0,0,s)
}
assert.equal(mod.exports.SURVIVAL_SECONDS,300);assert.equal(mod.exports.BOSS_SECONDS,180)
assert.equal(mod.exports.REWARD_WINDOW_SECONDS,540)
const old={ms:107500,average:0,hero:0}
{
 const {swarmHealth,feedbackSlot}=mod.exports
 const early=make(0,6),late=make(0,7,1),end=make(4,9)
 assert(!early.finalRules.counter&&late.finalRules.counter&&make(1,0,1).finalRules.counter)
 assert.equal(early.finalRules.swarm,1)
 const {huntHealth}=mod.exports
 // The opening boost tapers as the number on screen rises. Neither the
 // late pressure curve nor the opening multiplier is applied to mini-bosses.
 for(const g of [early,end]){
  const r=g.finalRules
  assert(huntHealth(0,0,r)>huntHealth(0,850,r))
  assert(huntHealth(7,2800,r)>swarmHealth(2800,r.swarm))
  assert(huntHealth(8,50,r)>1)
  assert.equal(huntHealth(9,2150,r),.92)
  const field=make(g.mission.difficultyIndex,g.mission.chapter,g.mission.part)
  field.kills=120;field.wave()
  assert.equal(field.boss.id,9)
  const same=make(g.mission.difficultyIndex,g.mission.chapter,g.mission.part)
  same.spawn(9,5)
  assert.equal(field.boss.max,same.boss.max*.92)
 }
 assert(huntHealth(0,0,end.finalRules)>huntHealth(0,0,early.finalRules))
 assert.equal(swarmHealth(850,end.finalRules.swarm),1)
 const middle=swarmHealth(1700,end.finalRules.swarm)
 assert(middle>1&&middle<end.finalRules.swarm)
 assert.equal(swarmHealth(2800,end.finalRules.swarm),end.finalRules.swarm)
 for(const chapter of [6,8])assert.equal(mod.exports.rageInterval(chapter,4,3),3)
 for(const difficulty of [1,2,3,4])for(const lead of [0,1,3])for(const hp of [50,51]){
  const brain=new GuardianBrain(9,lead,108,difficulty)
  brain.index=1
  brain.tick({x:120,y:0,hp,max:100,id:10},p,{x:0,y:195},0,true,noop,noop)
  assert.equal(brain.cast.led,lead===1||lead===3&&difficulty>=2&&hp===50)
 }
 for(const d of [0,1,2,3,4])for(const escape of [false,true]){
  const b={id:10,x:-220,y:0,hp:100,max:100},hero={x:0,y:0}
  const brain=new GuardianBrain(9,0,0,d)
  brain.feedback(b,hero,{x:195,y:0},0,noop)
  const cast=brain.cast
  assert.equal(cast.slot,feedbackSlot)
  const strip=structuredClone(cast.strikes[0])
  let hits=0
  for(let i=0;i<120;i++){
   const turn=escape&&i*dt>.45
   hero[turn?'y':'x']+=195*dt
   brain.tick(b,hero,turn?{x:0,y:195}:{x:195,y:0},i*dt,true,()=>++hits,noop)
   assert.deepEqual([cast.strikes[0].x,cast.strikes[0].y,cast.strikes[0].angle],[strip.x,strip.y,strip.angle])
   if(i*dt<cast.wind)assert.equal(hits,0)
  }
  assert.equal(hits,escape?0:1)
  assert.equal(brain.index,0,'a counter cannot skip the next chapter attack')
  assert.equal(brain.dodges,Number(escape))
 }
 for(const g of [early,late,end]){
  g.idle=true;g.seek(30);g.wave()
  const duel=g.duel,brain=g.boss.guardian
  duel.next=g.t;g.tick(dt,0,0);assert(duel.task)
  g.t=duel.task.leftAt;g.tick(dt,1,0)
  assert.equal(duel.misses,1)
  assert.equal(brain.cast?.slot===feedbackSlot,g!==early)
  assert.equal(g.timeLimit,duel.started+180)
 }
}
assert.deepEqual(restoreTimes({0:old,1:{...old,ms:240000},2:{...old,ms:240001}}),{0:old,1:{...old,ms:240000}})
{
 const g=make()
 g.seek(29.99);g.idle=g.god=true;g.kills=2999
 for(let i=0;i<95;i++)g.tick(dt,0,0)
 assert(g.t>300&&!g.duel&&!g.timedOut)
 assert.equal(g.timeLimit,Infinity)
 g.kills++;g.tick(dt,0,0)
 assert.equal(g.duel.started,g.t);assert.equal(g.boss.id,10)
 assert.equal(g.timeLimit-g.t,180)
 g.tick(dt,0,0)
 const time=g.t
 g.choices=[0];g.tick(2,1,1);assert.equal(g.t,time)
 g.choices=[]
 g.t=420;g.tick(dt,0,0);assert(!g.timedOut)
 g.t=g.timeLimit-dt;g.tick(dt,0,0);assert.equal(g.t,g.duel.started+180)
 assert(g.timedOut&&!g.won)
 g.openings=2;g.openingUntil=545;g.msg('seek')
 g.seek(20);assert(!g.duel&&!g.timedOut&&!g.openings&&!g.counterBonus&&!g.until)
 const weekly=new Game(g.circuit.profile.up,noop,0,0,g.circuit.profile,false,{config:{threat:1}})
 assert.equal(weekly.timeLimit,90)
}
// Check every matching zone including both ends of the curve. Gear is fixed.
let checked=0
for(let c=0;c<10;c++)for(let part=1;part<=30;part++){
 let prior
 for(let d=0;d<5;d++){
  const g=make(d,c,part)
  g.spawn(0,1,()=>.5)
  const mob=g.enemies[0].max
  g.seek(30);g.wave()
  const stats=[mob,g.threat,g.boss.max,g.finalRules.impact*Math.sqrt(g.threat)]
  if(prior)assert(stats.every((v,k)=>v>prior[k]),[c+1,part,d,stats,prior].join(' / '))
  prior=stats;checked++
 }
}
assert.equal(checked,1500)
const ids=new Set(),failed=[],still=[]
let walks=0,cases=0
for(let c=0;c<10;c++){
 let hp=0,impact=0,threat=0
 for(let d=0;d<5;d++){
  const g=make(d,c);g.seek(30);g.wave()
  assert.equal(g.duel.difficulty,d)
  assert(g.boss.max>hp&&g.threat>threat&&g.finalRules.impact*Math.sqrt(g.threat)>impact,'strength '+d+'-'+c)
  hp=g.boss.max;threat=g.threat;impact=g.finalRules.impact*Math.sqrt(g.threat)
  const list=movesAt(c,d)
  assert.equal(list.length,4+d)
  if(d)assert.deepEqual(list.slice(0,-1),movesAt(c,d-1))
  const used=new Set()
  for(let i=0;i<34;i++){
   g.duel.tick(300+i*.01,.01,p,1-i/35,i,false,false,3)
   const slot=g.duel.slot(i);assert(slot>=0&&slot<list.length)
   used.add(slot)
  }
  assert.equal(used.size,list.length)
  if(d)assert.equal(new BossDuel(c,300,d).slot(1),3+d)
 }
 const data=guardianMoves[c]
 for(let slot=0;slot<data.length;slot++){
  assert(!ids.has(data[slot].id));ids.add(data[slot].id)
  const tier=moveTier(slot)
  // Move in one of 24 directions after 250 ms, sometimes stopping short.
  // A higher-tier pattern must have a way out even at base movement speed.
  for(const hp of [100,42])for(const range of [82,232,391]){
   const dodge=(angle,duration,delay=.25,entering=false)=>{
    const enemy={id:10,x:range,y:0,hp,max:100}
    const brain=new GuardianBrain(c,0,0,4)
    const pilot={...p},v={x:195*Math.cos(angle),y:195*Math.sin(angle)}
    let hit=false
    for(let f=0;f<360;f++){
     const t=f*dt
     const velocity=t<delay?(entering?{x:0,y:195}:p):t<delay+duration?v:p
     if(f){pilot.x+=velocity.x*dt;pilot.y+=velocity.y*dt}
     brain.tick(enemy,pilot,velocity,t,!f,()=>{hit=true},noop,slot)
     if(!f){assert.equal(brain.cast.skill.id,data[slot].id);assert(brain.cast.wind>=.68);assert(brain.cast.ends<5.8)}
     if(hit||!brain.cast)return !hit
    }
    throw Error('cast never finished')
   }
   if(dodge(0,0))still.push([data[slot].id,hp,range])
   if(data[slot].id==='forecast'){
    // Run in a straight line for 250 ms, then turn across the marked path.
    assert(!dodge(Math.PI/2,.65,.25,true))
    assert(dodge(0,4,.25,true))
   }
   cases++
   let ok=false
   for(const duration of [4,1,.42,.25]){
    for(let k=0;k<24&&!ok;k++)ok=dodge(k*Math.PI/12,duration)
    if(ok)break
   }
   if(!ok)for(let k=0;k<24&&!ok;k++)ok=dodge(k*Math.PI/12,3,1.4)
   if(!ok)failed.push([data[slot].id,hp,range,tier])
  }
 }
 for(let n=0;n<12;n++){
  const task=new BreakTask(c,300,{x:0,y:0},n)
  const a={...p}
  let result,aim
  for(let f=0;!result&&f<480;f++){
   if(f%8===0&&f>=18+n*2)aim={...task.marker}
   if(aim){
    const x=aim.x-a.x,y=aim.y-a.y
    const d=Math.hypot(x,y)
    if(d>12){a.x+=195*dt*x/d;a.y+=195*dt*y/d}
   }
   result=task.tick(300+f*dt,a,dt)
  }
  assert.equal(result,'clear',c+' / '+n)
  walks++
 }
 const duel=new BossDuel(c)
 duel.tick(319,dt,p,.92,2,true,false,3);assert(!duel.task)
 duel.tick(320,dt,p,.92,3,false,false,3);assert(duel.task)
 assert.equal(duel.tick(328,dt,p,.88,3,false,false,3),'miss');assert.equal(duel.misses,1)
 duel.tick(355,dt,p,.72,4,false,false,3);assert(duel.task)
 duel.tick(356,dt,p,.12,4,false,true,3);assert(!duel.task)
 const late=new BossDuel(c)
 assert(!late.ready(420,.12))
 late.clears=4
 assert(!late.ready(419,.12)&&late.ready(420,.12))
 late.tick(420,dt,p,.12,5,false,true,3);assert(!late.task&&!late.lastBreak)
 late.tick(421,dt,p,.12,6,false,false,3);assert(late.task&&late.lastBreak)
 assert.equal(late.tick(430,dt,p,.12,6,false,false,3),'miss')
 late.tick(465,dt,p,.12,6,false,false,3);assert(!late.task)
}
console.log('Boss clock from kill gate +180, 1,500 zones, 50 chapter/tier checks,',ids.size,'attacks,',cases,'escape cases,',walks,'puzzle routes. Non-central attacks:',still.length)
if(process.env.SHOW_STILL)console.log(JSON.stringify(still))
assert.deepEqual(failed,[])

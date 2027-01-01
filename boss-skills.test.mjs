import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url)
const {build}=createRequire(require.resolve('vite'))('esbuild')
const entries=['domain/bossSkills','game','meta','domain/encounter','domain/outage']
const code=await build({stdin:{contents:entries.map(p=>"export * from './src/"+p+"'").join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
new Function('module','require',code.outputFiles[0].text)(mod,()=>({}))
const {bossSkills,GuardianBrain,LaneSkill,choreography,within,tip,rayAngle,waveRadius,warningAge,Game,initial,encounter,simulate}=mod.exports
const dt=1/60,zero={x:0,y:0},noop=()=>{}
function run(chapter,index,id,hp,d,a,duration,wait=.2){
 const g=new GuardianBrain(chapter),boss={x:d,y:0,id,hp,max:100},hero={...zero}
 const v={x:Math.cos(a)*195*dt,y:Math.sin(a)*195*dt}
 g.index=index
 const hits=[]
 for(let f=0;f<300;f++){
  const t=f*dt
  if(t>=wait&&t<wait+duration){hero.x+=v.x;hero.y+=v.y}
  g.tick(boss,hero,zero,t,f===0,damage=>hits.push({damage,t}),noop)
  if(!g.cast)break
 }
 return hits
}
function sample(s,t){
 const pt=(a,r)=>({x:s.x+Math.cos(a)*r,y:s.y+Math.sin(a)*r})
 if(s.shape==='dart'||s.shape==='rush')return tip(s,t)
 if(s.shape==='disc'||s.shape==='fan')return pt(s.angle,(s.inner+s.r)/2)
 if(s.shape==='wave')return pt(s.angle+Math.PI,waveRadius(s,t))
 return pt(rayAngle(s,t),s.length/2)
}
assert.equal(bossSkills.length,10)
assert.equal(new Set(bossSkills.flat().map(s=>s.id)).size,20)
assert.equal(new Set(bossSkills.flat().map(s=>s.name)).size,20)
let paths=0,areas=0,beats=0
for(const [chapter,pair] of bossSkills.entries()){
 assert.equal(pair.length,2)
 for(const [index,skill] of pair.entries()){
  for(const [id,hp] of [[9,10],[10,51],[10,50]]){
   const rage=id===10&&hp<=50
   const boss={x:240,y:0,id,hp,max:100}
   const cast=choreography(chapter,index,boss,zero,zero,0)
   assert.equal(cast.rage,rage)
   assert.equal(cast.mini,id===9)
   assert.equal(cast.skill.id,skill.id)
   assert(cast.wind>=.78)
   assert(cast.ends<skill.cycle+(id===9?.8:rage?-.52:0))
   for(const s of cast.strikes){
    const mid=s.start+s.duration/2
    const pt=sample(s,mid)
    assert(s.start-warningAge(s,cast)>=.78)
    assert.equal(within(s,mid,pt),!s.fake,skill.id)
    assert.equal(within(s,s.start-dt,pt),false)
    assert.equal(within(s,s.start+s.duration,pt),false)
    assert.equal(within(s,mid,{x:2010,y:0}),false)
    if(s.shape==='wave'){
     const gap={x:s.x+Math.cos(s.angle)*waveRadius(s,mid),y:s.y+Math.sin(s.angle)*waveRadius(s,mid)}
     assert.equal(within(s,mid,gap),false)
    }
    if(s.inner)assert.equal(within(s,mid,s),false)
    areas++
   }
   // Test short sidesteps, continuous movement, and delayed exit from a safe center.
   for(const d of [82,240,id===9?360:395]){
    const idle=run(chapter,index,id,hp,d,0,0)
    for(const [i,hit] of idle.entries()){
     assert(hit.t>=cast.wind)
     assert.equal(hit.damage,Math.round(skill.damage*(id===9?.64:1)))
     if(i)assert(hit.t-idle[i-1].t>=.64)
    }
    if(id===10&&!(skill.id==='tomb'&&!rage))assert(idle.length,skill.id+' should hit stationary target')
    const late=skill.id==='tomb'&&rage
    let safe=0
    for(let k=0;k<24;k++){
     for(const secs of [.25,.5,.9,1.4,4]){
      if(!run(chapter,index,id,hp,d,k*Math.PI/12,secs,late?1.81:.2).length){safe++;break}
     }
    }
    assert(safe>=2,skill.id+' requires a viable escape · '+[id,hp,d,safe])
    paths++
   }
  }
 }
 const lane=new LaneSkill(chapter)
 let total=0,hitCount=0
 for(let i=0;i<2;i++){
  const skill=pair[i]
  lane.tick(lane.next,noop)
  assert.equal(lane.skill.id,skill.id)
  for(let t=lane.started+dt;t<lane.next;t+=dt){
   lane.tick(t,scale=>{
    assert(Math.abs(t-lane.started-lane.charge-skill.beats[hitCount])<=dt+1e-6)
    hitCount++;beats++;total+=scale
   })
  }
  assert.equal(hitCount,skill.beats.length)
  assert(Math.abs(total-skill.lane/1.65)<1e-6)
  hitCount=total=0
 }
}
console.log('Passed',areas,'strike volumes,',paths,'base-speed escape scenarios and',beats,'timed lane hits')

// A cardinal direction is a valid prediction even when input is normalized.
const b={x:240,y:0,hp:100,max:100,id:10}
const forecast=choreography(2,0,b,zero,{x:0,y:1},0)
assert(Math.abs(forecast.strikes[1].x)<1e-5)
assert.equal(forecast.strikes[1].y,97)
const barrage=choreography(1,0,{...b,hp:50,y:140},zero,zero,0)
assert(Math.abs(barrage.strikes[1].angle-barrage.strikes[2].angle+Math.PI)<1e-5)
const flame=new GuardianBrain(5),player={x:0,y:0}
flame.tick(b,player,zero,0,true,noop,noop)
player.x=65
flame.tick(b,player,zero,.41,true,noop,noop)
player.x=100
flame.tick(b,player,zero,.5,true,noop,noop)
assert.deepEqual(flame.cast.strikes.map(s=>s.x),[0,65,100,100])
for(let chapter=0;chapter<10;chapter++){
 const profile=initial()
 profile.run.best=profile.run.cleared=30*chapter+29
 const g=new Game(profile.up,noop,0,0,profile)
 g.idle=true
 g.seek(30);g.tick(dt,0,0)
 const boss=g.boss
 assert.equal(boss.id,10)
 assert.equal(boss.guardian.cast.skill.id,bossSkills[chapter][0].id)
 assert.equal(boss.guardian.cast.rage,false)
 const start=g.t
 g.choices=[0]
 g.tick(dt,0,0)
 assert.equal(g.t,start)
 g.choices=[]
 g.hp=g.max=10000
 boss.hp=boss.max/2
 for(let j=0;j<300&&boss.guardian.index<2;j++)g.tick(dt,0,0)
 assert.equal(g.duel.phase,2)
 assert.equal(boss.guardian.cast.skill.id,mod.exports.guardianMoves[chapter][3].id)
 assert(boss.guardian.cast.rage)
 boss.hp=0
 g.tick(dt,0,0)
 assert(g.won&&!g.boss)
 const p=new Game(profile.up,noop,0,0,profile)
 p.idle=true
 p.seek(3.5);p.t=50;p.kills=120
 p.tick(dt,0,0)
 assert.equal(p.boss.id,9)
 p.boss.x=p.x+180;p.boss.y=p.y
 p.tick(dt,0,0)
 assert(p.relay)
 assert(!p.boss.guardian.cast)
 p.t=64
 p.tick(dt,0,0)
 assert(p.boss.guardian.cast.mini)
 p.seek(8)
 assert(!p.boss&&!p.hostile.length)
 const regular=encounter(profile)
 assert(mod.exports.recordOutage(profile.run,mod.exports.targetFor(profile.run),3,'test'))
 const fight=encounter(profile)
 assert.notEqual(regular,fight)
 assert.equal(fight.g.enemies[0].hp,Math.round(regular.g.enemies[0].max*.82))
 for(let frame=0;frame<120;frame++)simulate(profile,dt)
 assert.equal(fight.technique.skill.id,bossSkills[chapter][0].id)
 assert.equal(fight.technique.beat,1)
 fight.g.hp=0
 simulate(profile,dt)
 assert(fight.retry)
 simulate(profile,3.1)
 const retry=encounter(profile)
 assert.notEqual(fight,retry)
 assert.equal(retry.technique.started,-Infinity)
 assert.equal(retry.g.enemies[0].hp,Math.round(regular.baseHp*.82))
}
assert(!encounter(initial()).technique)
console.log('Passed prediction, tracking lock, phase changes, pause, death, relay priority, seek, weakening and retry')

// Multiple hits in the same pattern share one multiplier. A fully dodged
// pattern ends the chain. The idle boss and mid-boss rules stay independent.
for(const id of [9,10]){
 const brain=new GuardianBrain(0),boss={x:180,y:0,id,hp:100,max:100}
 const pattern=(hit=true,avoid=false)=>{
  let t=brain.next+.1
  const previous=brain.danger
  const damage=[]
  for(let frame=0;frame<300;frame++,t+=dt){
   const pos=avoid&&frame?{x:0,y:600}:zero
   brain.tick(boss,pos,zero,t,frame===0,n=>{damage.push(n);return hit},noop)
   if(!brain.cast)break
   assert.equal(brain.danger,previous)
  }
  return damage
 }
 for(const count of [1,2,3,3,3]){
  const danger=brain.danger,index=brain.index
  const raw=bossSkills[0][index%2].damage
  const hits=pattern()
  assert(hits.length)
  assert(hits.every(n=>n===Math.round(raw*(id===9?.64:1+danger/100))))
  assert.equal(brain.danger,id===9?0:15*count)
 }
 assert.equal(pattern(true,true).length,0)
 assert.equal(brain.danger,0)
 pattern()
 pattern(false)
 assert.equal(brain.danger,0)
}

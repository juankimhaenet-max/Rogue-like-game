import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url)
const {build}=createRequire(require.resolve('vite'))('esbuild')
const entries=['meta','game','domain/outage','domain/encounter','domain/campaign','infrastructure/profileCodec','application/sortie']
const code=await build({stdin:{contents:entries.map(p=>"export * from './src/"+p+"'").join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
new Function('module','require',code.outputFiles[0].text)(mod,()=>({}))
const m=mod.exports
const at=(i)=>{
 const s=m.initial()
 Object.assign(s.run,{difficulty:Math.floor(i/300),cleared:i%300,best:i})
 return s
}
const launch=s=>new m.Game(s.up,()=>{},0,0,s)
const reload=s=>m.migrate(m.encode(s))
assert.equal(m.migrate('{"run":{"cleared":9}}').run.outage,null)
for(let i=0;i<m.allStages;i++){
 const s=at(i),t=m.targetFor(s.run),boss=Math.ceil((i%300+1)/5)*5
 assert.deepEqual(t,{difficulty:Math.floor(i/300),boss,cycle:0})
 assert.equal(m.targetName(t),Math.floor((boss-1)/30)+1+'-'+((boss-1)%30+1))
 assert(m.recordOutage(s.run,t,1,'one'))
 assert.equal(m.activeCuts(s.run),boss===i%300+1?1:0)
 if(boss!==i%300+1)continue
 const base=m.encounter(at(i)).g.enemies[0].max
 for(const count of [1,2,3]){
  if(count>1)assert(m.recordOutage(s.run,t,count,'run'+count))
  const f=m.encounter(s),expected=Math.round(base*(100-6*count)/100)
  assert.equal(f.g.enemies[0].hp,expected)
  assert.equal(f.g.enemies[0].max,expected)
  assert.equal(m.encounter(reload(s)).g.enemies[0].max,expected)
  f.retry=.01;m.simulate(s,.1)
  assert.equal(m.encounter(s).g.enemies[0].max,expected)
 }
}
const s=at(89),f=m.encounter(s),g=launch(s)
g.relayCount=2
assert(m.checkpoint(s,g));assert(!m.checkpoint(s,g))
const weaker=m.encounter(s)
assert.notEqual(weaker,f)
assert.equal(m.encounter(s),weaker)
assert.equal(weaker.g.enemies[0].max,Math.round(f.baseHp*.88))
const direct=launch(s),other=launch(at(89))
direct.spawn(10,30);other.spawn(10,30)
assert.equal(direct.boss.max,other.boss.max)
assert.equal(m.settleSortie(s,weaker.g),undefined)
g.t=100;g.gold=70;g.hp=0
assert(m.settleSortie(s,g))
const after=reload(s),before=m.encode(after)
assert.equal(m.settleSortie(after,g),undefined)
assert.equal(m.encode(after),before)
for(const outcome of ['won','timeout','quit']){
 const next=launch(s)
 if(outcome!=='quit'){next.seek(30);next.wave()}
 next.t=outcome==='timeout'?next.timeLimit:outcome==='won'?340:90
 next.won=outcome==='won';next.relayCount=1
 assert(m.settleSortie(s,next))
 assert.equal(s.run.outage.count,2)
}
assert.equal(m.encounter(s),weaker)
assert(m.travel(s.run,0,25))
assert.equal(launch(s).powerTarget,null)
assert.equal(m.activeCuts(s.run),0)
assert.equal(m.checkpoint(s,Object.assign(launch(s),{relayCount:3})),true)
assert.equal(s.journey.chapters[0].cuts,3)
assert.equal(m.checkpoint(s,Object.assign(launch(s),{relayCount:3})),false)
assert.equal(reload(s).run.outage.count,2)
assert(m.travel(s.run,0,90));assert.equal(m.activeCuts(s.run),2)
const final=m.encounter(s)
final.g.enemies[0].hp=0
assert(m.simulate(s,1/60))
assert.equal(s.run.outage,null);assert.equal(m.targetFor(s.run).boss,95)
assert(!m.recordOutage(s.run,g.powerTarget,3,'stale'))
const hard=at(601),a=launch(hard)
hard.run.sinceRebirth=601
a.relayCount=3;assert(m.checkpoint(hard,a));assert(m.travel(hard.run,0,5))
assert.equal(m.activeCuts(hard.run),0)
assert.equal(reload(hard).run.outage.difficulty,2)
assert(m.travel(hard.run,2,2));assert(m.rebirth(hard.run))
assert.equal(hard.run.outage,null)
assert(!m.checkpoint(hard,a))
for(const count of [0,1.1,4,'3',-1]){
 const b=at(13)
 b.run.outage={...m.targetFor(b.run),count,sortie:'bad'}
 assert.equal(reload(b).run.outage,null)
}
for(let i=1;i<=5;i++){
 const b=at(i*300-1)
 b.run.outage={difficulty:i,cycle:0,boss:5,count:3,sortie:'premature'}
 assert.equal(reload(b).run.outage,null)
 b.run.cleared++;b.run.best++
 assert.equal(m.targetFor(b.run),null)
}
console.log('Outage OK · 1,500 frontiers, 900 boss HP checks, retry, save, replay, rebirth, 4 outcomes, settlement once')

// Run the actual game logic with deterministic drops, no network or user data.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
const files=['game','meta','domain/crewAccess','domain/campaign','domain/training','domain/encounter',
 'domain/pilotGrowth','application/expedition','application/sortie','application/practice','infrastructure/profileCodec']
const code=await build({stdin:{contents:files.map(f=>"export * from './src/"+f+"'").join(';'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
let seed=42
Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
new Function('module','require',code.outputFiles[0].text)(mod,()=>({}))
const m=mod.exports
const roster=['키온','틴트','리프']
const load=profile=>m.migrate(JSON.stringify(profile))
assert.deepEqual(m.crewGates.map(c=>[c.name,c.required,c.startLevel]),[['키온',0,1],['틴트',150,3],['리프',300,6]])
assert.equal(m.migrate(null).lesson,'new')
assert.equal(load({wins:1}).lesson,'later')
for(const n of [0,5,10,30,149,150,151,299,300,301,1500]){
 const s=load({run:{best:n,pilot:2},wins:100,best:420,seconds:72000})
 const count=n<150?1:n<300?2:3
 assert.deepEqual(s.characters,roster.slice(0,count))
 assert.equal(s.run.pilot,n<300?0:2)
 assert.equal(m.nextRecruit(s)?.name,roster[count])
 assert.equal(m.crewProgress(s,2).remaining,Math.max(0,300-n))
 assert.deepEqual(m.migrate(m.encode(s)),s)
}
const legacy=load({characters:['민수','지우','소미'],run:{pilot:2,best:10},crew:[{}, {lv:16},{lv:11}]})
assert.deepEqual(legacy.characters,roster)
assert.equal(legacy.run.pilot,2)
legacy.run.best=300
m.recruit(legacy)
assert.deepEqual(legacy.crew.slice(1,3).map(c=>c.lv),[16,11])
const s=m.initial()
s.gold=s.alloy=s.core=500000
s.armory.parts=50000
for(const action of ['star','lv','awake'])assert(!m.train(s,1,action))
assert(!m.forgeWeapon(s,1))
const manual=new m.Game(s.up,()=>{},0,0,s)
manual.t=321;manual.won=true;manual.bossKills=1
assert(m.settleSortie(s,manual))
assert.deepEqual(s.characters,['키온'])
assert.equal(s.run.best,0)
assert.equal(m.crewProgress(s,1).remaining,150)
for(const [id,last,floor] of [[1,150,3],[2,300,6]]){
 const p=load({run:{best:last-1,cleared:last-1,xp:1440000}})
 p.up.fill(2450);p.crew[0].lv=20;p.armory.levels[0]=24;p.smith.levels.fill(20)
 for(let k=0;k<8;k++){
  const v=m.give(p,k*6,5);p.load[k]=v.uid
 }
 const count=p.characters.length
 assert.equal(m.encounter(p).stage.part,30)
 for(let i=0;i<60*30&&p.run.best<last;i++){
  assert.deepEqual(p.characters,roster.slice(0,id))
  m.advance(p,1/60)
 }
 assert.equal(p.run.best,last)
 assert.equal(m.joinedPilot(p,count),id)
 assert.deepEqual(p.characters,roster.slice(0,id+1))
 assert.equal(p.run.pilot,0)
 assert.equal(p.crew[id].lv,floor)
 assert.equal(m.unlockedCount(p,id),id+1)
 assert(m.train(p,id,'lv')===false) // no diamonds before the first minute
 p.run.pilot=id
 if(id===2){
  assert(m.rebirth(p.run))
  assert(m.travel(p.run,1,1))
 }
 assert(m.travel(p.run,0,1))
 const again=m.migrate(m.encode(p))
 assert.equal(again.run.best,last)
 assert.equal(again.run.pilot,id)
 assert.equal(m.joinedPilot(again,p.characters.length),-1)
 assert.deepEqual(again.characters,p.characters)
}
const r=m.fresh()
let previous=0
for(let i=0;i<m.allStages;i++){
 r.difficulty=Math.floor(i/m.endStage);r.cleared=i%m.endStage
 const stage=m.sector(r),pressure=m.sortiePressure(stage)
 assert(Number.isFinite(pressure)&&pressure>0)
 if(r.cleared)assert(pressure>previous)
 else if(i)assert(pressure>=previous*.75&&pressure<previous)
 if(stage.boss)assert(Number.isFinite(m.bossMaxHp(stage)))
 previous=pressure
}
console.log('Crew joins on the actual 150th/300th clear. Manual wins, legacy saves, resets and 1,500 stages checked.')
const player=m.initial(),original=m.encode(player)
const g=new m.Practice(()=>{})
const tick=(n,x=0,y=0)=>{for(let i=0;i<n&&!g.choices.length;i++)g.tick(1/60,x,y)}
tick(60*430)
assert.equal(g.step,'drag')
assert(!g.timedOut)
assert.equal(g.enemies.length,0)
assert.equal(m.finishPractice(player,g,()=>true),0)
tick(23,1)
assert.equal(g.step,'hit')
tick(300)
assert.equal(g.step,'gem')
tick(400,0,1)
assert(Math.hypot(g.focus.x-g.x,g.focus.y-g.y)<280)
tick(128,0,-1)
assert.equal(g.step,'pick')
assert.equal(g.lv,3)
g.choose(g.choices[1])
assert.equal(g.step,'pick')
g.choose(m.practiceCard)
assert(g.circuit.evo.has(m.practiceRecipe))
assert.equal(g.step,'fusion')
tick(120)
assert.equal(g.step,'plug')
tick(2400)
assert.equal(g.step,'plug')
for(let i=0;i<110&&g.step!=='done';i++){
 const {x,y}=g.focus
 tick(1,x-g.x,y-g.y)
}
assert.equal(g.step,'plug')
assert(g.progress>0&&g.progress<1)
tick(90)
assert.equal(g.step,'done')
assert.equal(g.relayCount,1)
assert(!m.checkpoint(player,g))
assert(!m.settleSortie(player,g))
assert.equal(original,m.encode(player))
assert.equal(m.finishPractice(player,g,()=>false),-1)
assert.equal(original,m.encode(player))
let saved
assert.equal(m.finishPractice(player,g,()=>{saved=m.encode(player);return true}),45)
assert.equal(player.gold,m.firstPracticeGold)
assert(player.gold>=m.quote(0,1,0).price+m.quote(0,1,1).price)
assert.equal(m.finishPractice(player,g,()=>true),0)
const restored=m.migrate(saved)
assert.equal(restored.lesson,'done')
assert.equal(m.finishPractice(restored,g,()=>true),0)
assert.deepEqual(restored,{...m.initial(),lesson:'done',gold:45})
console.log('Practice uses movement, combat, XP, evolution and a real relay. No timeouts, normal loot, checkpoints or duplicate reward.')

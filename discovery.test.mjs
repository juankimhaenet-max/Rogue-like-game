import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const steps=JSON.parse(readFileSync(new URL('./src/data/skillUnlocks.json',import.meta.url)))
const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
const source=['game','meta','application/sortie','application/expedition','domain/arsenal','domain/discovery','domain/evolutionGoals'].map(f=>"export * from './src/"+f+"'").join(';')
const code=await build({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
let seed=16
Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
new Function('module','require',code.outputFiles[0].text)(mod,()=>({}))
const m=mod.exports
const play=(s,h=0)=>new m.Game(s.up,()=>{},h,0,s)
const resume=s=>m.migrate(JSON.stringify(s))
const finish=(s,seconds)=>{
 const g=play(s)
 g.t=seconds
 const result=m.settleSortie(s,g)
 assert.equal(m.settleSortie(s,g),undefined)
 return result.gains.unlocked
}
const s=m.initial()
assert.equal(m.availableCount(s),14)
for(let hero=0;hero<3;hero++){
 const c=play(s,hero).circuit
 assert.equal(m.fieldSkills.filter(d=>c.allowed(d.id)).length,12)
 for(let j=0;j<30;j++)for(const x of c.offers())assert(!steps.some(d=>d.id===x-m.skillOffset))
}
assert.equal(new Set(steps.map(k=>k.id)).size,35)
let previous=0
for(const {id,seconds} of steps){
 assert(seconds>previous)
 assert.equal(m.nextDiscovery(s).id,id)
 assert(!m.discovered(s,id,seconds-previous-.001))
 assert(m.discovered(s,id,seconds-previous))
 assert.deepEqual(finish(s,seconds-previous),[id])
 assert.equal(m.availableCount(resume(s)),15+steps.findIndex(d=>d.id===id))
 previous=seconds
}
assert.equal(m.nextDiscovery(s),undefined)
assert.equal(m.availableCount(s),49)
const beginner=m.initial()
m.accrue(beginner,3600)
assert.equal(m.availableCount(beginner),14,'offline auto rewards leaked into field unlocks')
assert.deepEqual(finish(beginner,17.25),[])
assert.deepEqual(finish(beginner,12.75),[12])
const saved=resume(beginner)
assert.deepEqual(saved.unseen,[12])
const upcoming=play(saved)
const first=upcoming.circuit.offers()
assert(first.includes(m.skillOffset+12))
assert.equal(upcoming.circuit.debut,12)
assert(!upcoming.circuit.offers().includes(m.skillOffset+12))
m.settleSortie(saved,upcoming)
assert.deepEqual(resume(saved).unseen,[])
const later=resume({...s,unseen:[43,43,-1,777]})
const keyon=play(later,0)
for(let i=0;i<10;i++)assert(!keyon.circuit.offers().includes(m.skillOffset+43))
m.settleSortie(later,keyon)
assert.deepEqual(resume(later).unseen,[43])
const tint=play(later,1)
const cards=[...tint.circuit.offers(),...tint.circuit.offers()]
assert(cards.includes(43+m.skillOffset))
const old=resume({...m.initial(),known:[26,26,99],unseen:undefined})
assert(m.discovered(old,26))
assert.equal(m.unlockTime(old,26),0)
assert.equal(m.nextDiscovery(old).id,12)
assert.deepEqual(old.known,[26])
assert.equal(m.allCombos.length,75)
s.draws.shared.fill(1)
for(const [i,recipe] of m.allCombos.entries()){
 const hero=Math.max(0,m.fieldSkills[recipe.a].owner,m.fieldSkills[recipe.b].owner)
 const rank=m.comboRank(i)
 for(const reverse of [false,true]){
  const g=play(s,hero)
  const order=[...Array(rank).fill(recipe.a),recipe.b]
  if(reverse)order.reverse()
  if(m.fieldSkills[recipe.a].requires>=0)g.choose(m.skillOffset+m.fieldSkills[recipe.a].requires)
  for(const id of order){
   assert(!g.circuit.evo.has(i))
   assert(g.circuit.allowed(id),recipe.name)
   g.choose(m.skillOffset+id)
  }
  assert(g.circuit.evo.has(i),recipe.name)
  assert.equal(g.highlight.name,recipe.name)
  assert.equal(g.circuit.evo.size,1)
 }
}
console.log('PASS · 35 sequential unlocks, carryover, prior saves, 75 recipes in both orders')


// Markers are private to each pilot. Pinning a goal must not consume or bias the draft.
{
 const original=seed,profile=resume(s)
 const idx=m.recipeKeys.indexOf('40+11')
 assert(idx>=0&&m.canPin(profile,idx))
 assert(!m.canPin(profile,idx,1))
 assert(!m.canPin(profile,-1))
 const offers=()=>{
  seed=302
  const g=play(profile)
  return Array.from({length:15},()=>g.circuit.offers())
 }
 const untargeted=offers()
 assert(m.pin(profile,idx))
 assert.deepEqual(offers(),untargeted)
 assert.equal(m.pinned(profile,0),idx)
 assert.equal(m.pinned(profile,1),-1)
 const pilot=play(profile)
 assert.equal(m.nearFinish(profile,0,pilot.circuit.rank,pilot.circuit.evo),-1)
 for(const id of [40,40])pilot.choose(m.skillOffset+id)
 assert.equal(m.nearFinish(profile,0,pilot.circuit.rank,pilot.circuit.evo),idx)
 pilot.choose(m.skillOffset+11)
 assert(pilot.discoveries.has(idx))
 assert.equal(pilot.highlight.combo,idx)
 assert.notEqual(m.nearFinish(profile,0,pilot.circuit.rank,pilot.circuit.evo),idx)
 assert(m.checkpoint(profile,pilot))
 assert(!m.checkpoint(profile,pilot))
 const loaded=resume(profile)
 assert(m.found(loaded,idx))
 assert.equal(m.pinned(loaded),idx)
 const retry=play(loaded)
 for(const id of [11,40,40])retry.choose(m.skillOffset+id)
 assert(!retry.discoveries.has(idx))
 assert.equal(retry.highlight.combo,idx)
 assert(m.pin(loaded,idx))
 assert.equal(m.pinned(loaded),-1)
 loaded.evolutionLog={pins:['oops','40+11',''],found:['oops','40+11','40+11']}
 assert.deepEqual(resume(loaded).evolutionLog,{pins:['','',''],found:['40+11']})
 seed=original
}

// Check that each new recipe really changes combat, not only the icon.
function combo(key,pilot=0,type=0){
 const g=play(s,pilot),c=g.circuit
 const recipe=m.allCombos[m.evolution[key]]
 for(const id of [recipe.a,recipe.a,recipe.b])g.choose(m.skillOffset+id)
 g.t=10
 const target=(x,id=0)=>{
  const b=new m.Bot(id,1)
  b.x=x;b.y=0;b.max=b.hp=1000;g.enemies.push(b)
  return b
 }
 const a=target(60,type),b=target(112)
 const cast=()=>g.signature.cast(g,pilot,a,1,15,false)
 return {g,c,a,b,cast}
}
{
 const {c,a,b}=combo('eject')
 c.hit(a,5,'melee')
 assert(a.x>60&&b.hp<1000)
}
{
 const {g,cast}=combo('macro')
 cast();cast();assert.equal(g.shots.length,0);cast()
 assert.equal(g.shots.length,3)
}
{
 const {g,a,b,cast}=combo('hotInk',1)
 cast()
 a.paintUntil=g.t+1
 g.signature.advance(g,60/720)
 assert(b.burn>g.t)
}
{
 const {g,cast}=combo('prism',1)
 cast();assert.equal(g.shots.length,1)
 cast();assert.equal(g.shots.length,5)
}
{
 const {g,cast,a}=combo('freeze',2)
 cast();assert(a.stop>g.t)
 assert.equal(g.circuit.status(a,1/60),0)
 g.t+=.5
 assert(g.circuit.status(a,1/60)>0&&g.circuit.status(a,1/60)<1)
}
{
 const {g,cast,a}=combo('encore',2)
 cast()
 const hp=a.hp
 g.t+=.17;g.signature.advance(g,1/60)
 assert(a.hp<hp)
 assert(g.signature.casts.some(x=>x.kind==='echo'))
}
{
 const {c,a,g}=combo('probe',0,9)
 c.hit(a,1)
 assert(a.hp<930)
 const hp=a.hp;c.hit(a,1)
 assert(a.hp>=hp-2)
 g.t+=2;c.hit(a,1)
 assert(a.hp<hp-70)
}
{
 const {c,g,a,b}=combo('shred')
 a.hp=12;c.hit(a,1);assert(a.erased);c.death(a)
 assert(b.venom>g.t)
}
{
 const {c,g}=combo('backup')
 g.hostile.push({x:10,y:0},{x:250,y:0});g.hp=g.max*.20;c.hurt(3)
 assert(g.hp>g.max*.25&&c.shield>0)
 assert.deepEqual(g.hostile.map(p=>p.x),[250])
}
{
 const {g,c,a}=combo('juice')
 g.hp=25;g.kills=20;c.death(a)
 assert(g.hp>25&&c.shield>=2)
}
{
 const {g,c,a}=combo('sprint')
 g.inv=0;g.kills=8;c.death(a)
 assert(g.inv>.5)
}
{
 const {c,a,b}=combo('frost')
 c.shots=3;c.hit(a,10)
 assert(b.hp<1000)
}
console.log('PASS · 12 evolved effects exercised against combat targets')

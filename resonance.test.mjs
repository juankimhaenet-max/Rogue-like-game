import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
const modules=['game','meta','domain/hunt','domain/arsenal','run','application/sortie','application/interrupted','infrastructure/profileCodec']
const {outputFiles}=await build({stdin:{contents:modules.map(f=>"export * from './src/"+f+"'").join(';'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
let seed=745
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
new Function('module','require',outputFiles[0].text)(mod,()=>({}))
const {Game,initial,items,branches,recipeFor,weaponIds,huntGoal,gates,chestTier,rememberRun,encode,migrate,recoverRun,settleSortie}=mod.exports
const dt=1/60
const create=(hero=0,s=initial())=>new Game(s.up,()=>{},hero,0,s)
const dummy=(g,x,y,id=0)=>{
 g.spawn(id,0)
 const e=g.enemies.at(-1)
 Object.assign(e,{x,y,readyAt:0,hp:1e7,max:1e7})
 return e
}
const data=name=>JSON.parse(readFileSync('src/data/'+name+'.json','utf8'))
const rules=data('hunt'),events=data('events')
assert.equal(rules.bossSeconds,180)
assert.equal(huntGoal,3000)
assert.deepEqual(gates.map(g=>g.kills),[120,400,850,1450,2150,3000])
assert(rules.waves.every((row,i)=>i===0||row.rate>rules.waves[i-1].rate&&row.limit>rules.waves[i-1].limit&&row.tier>rules.waves[i-1].tier))
assert.equal(rules.cap,500)
{
 const g=create()
 g.t=900;g.idle=g.god=true
 for(let i=0;i<90;i++)g.tick(dt,0,0)
 assert(!g.boss&&!g.duel&&!g.timedOut&&g.enemies.length<=rules.waves[0].limit)
 for(const [i,gate] of events.entries()){
  g.kills=gate.kills-1;g.wave()
  assert.equal(g.event,i)
  g.kills++;g.wave()
  assert.equal(g.event,i+1)
  assert(g.enemies.some(e=>e.id===gate.type))
  if(gate.type===10)break
  g.enemies=[]
 }
 assert.equal(g.timeLimit,g.duel.started+180)
 assert.deepEqual(g.enemies.map(e=>e.id),[10])
}
{
 const g=create()
 g.kills=huntGoal;g.idle=g.god=true
 // Bursts across gates must not skip the middle bosses or stack guardians.
 for(let n=0;n<5;n++){
  g.wave();g.wave()
  assert(!g.duel)
  assert.deepEqual(g.enemies.filter(e=>e.id>=9).map(e=>e.id),[9])
  const hp=g.boss.max
  g.boss.hp=0;g.tick(dt,0,0)
  assert(hp>0)
 }
 g.wave()
 assert.equal(g.boss.id,10)
 assert.equal(g.bossKills,5)
}
{
 const g=create()
 g.wave=()=>{}
 const e=dummy(g,1,1,5)
 g.tick(dt,0,0)
 assert.equal(g.kills,0)
 assert(!g.enemies.includes(e)&&!g.drops.length,'no credit for a contact detonation')
}
for(const start of [167.75,317,700]){
 for(const [remain,killed,win] of [[.04,true,true],[dt,true,false],[dt,false,false]]){
  const s=initial(),g=create(0,s)
  g.t=start;g.kills=huntGoal;g.event=events.length-1;g.wave()
  assert.equal(g.timeLimit,start+180)
  g.hp=g.max;g.inv=300;g.idle=true
  g.t+=120;g.tick(dt,0,0)
  assert(!g.won&&!g.timedOut&&g.duel.heat(g.t)>0)
  g.t=g.timeLimit-remain
  if(killed)g.boss.hp=0
  g.tick(dt,0,0)
  assert.equal(g.won,win);assert.equal(g.timedOut,!win)
  assert(settleSortie(s,g));assert.equal(s.wins,Number(win))
  assert.equal(!!s.times[0],win)
  assert(!settleSortie(s,g))
  assert(migrate(encode(s)))
 }
}
{
 const s=initial(),g=create(0,s)
 let writes=0
 for(let tick=540*60;tick<=600*60;tick++){
  g.t=tick/60
  if(mod.exports.checkpointDue(s,g)&&rememberRun(s,g))writes++
 }
 assert.equal(writes,5)
 assert(!mod.exports.checkpointDue(s,g,true))
 g.t+=.5
 assert(!mod.exports.checkpointDue(s,g))
 assert(mod.exports.checkpointDue(s,g,true))
 g.t=4838
 assert(rememberRun(s,g))
 assert.equal(s.interrupted.t,g.t)
 assert.equal(s.interrupted.huntSeconds,g.t)
 const q=migrate(encode(s))
 assert(recoverRun(q));assert(!recoverRun(q));assert.equal(q.wins,0)
 assert.equal(q.seconds,g.t)
 assert.equal(q.best,g.t)
 assert.equal(q.boxSeconds,mod.exports.SURVIVAL_SECONDS)
 const legacy=migrate(encode(s))
 delete legacy.interrupted.huntSeconds
 legacy.interrupted.t=315
 assert(recoverRun(legacy))
 const invalid=migrate(encode(s))
 invalid.interrupted.t+=rules.bossSeconds
 assert(!recoverRun(invalid))
 // Slow hunters still get normal pause/resume checkpoints in their duel.
 g.kills=huntGoal;g.event=events.length-1;g.wave()
 g.t+=120
 assert(rememberRun(s,g));assert.equal(s.interrupted.huntSeconds,g.duel.started)
 const resumed=migrate(encode(s))
 const recovered=recoverRun(resumed)
 assert(recovered);assert.equal(resumed.seconds,g.t)
 assert.equal(resumed.boxSeconds,mod.exports.SURVIVAL_SECONDS)
 assert.deepEqual(recovered.gains,settleSortie(s,g).gains)
}
const book=data('evolutions')
assert.equal(book.length,8*6)
assert.equal(new Set(book.map(d=>d.name)).size,48)
assert.equal(new Set(book.map(d=>[d.shape,d.n,d.r].join())).size,48)
assert.equal(mod.exports.allCombos.length,27)
assert(mod.exports.allCombos.every(d=>Number.isInteger(d.flash)&&d.flash>=0&&d.flash<6))
{
 const g=create()
 g.links.proc(g,g,1,2)
 g.links.proc(g,g,3,1)
 g.t+=.15
 for(let j=0;j<30;j++)g.links.proc(g,{x:16,y:8},1,4,129)
 assert.equal(g.links.procs.length,2)
 assert.deepEqual(g.links.procs[0],{x:16,y:8,element:1,tier:4,r:129,at:g.t})
 g.t+=.36;g.links.advance(g)
 assert.equal(g.links.procs.length,1)
 assert.equal(g.links.procs[0].tier,4)
}
assert(!/도시락|급식|봉투|빨래|사과 간식|뽁뽁|짝꿍|통돌이/.test(JSON.stringify([items,book,mod.exports.fieldSkills,mod.exports.allCombos])))
for(const id of [0,1,2,3,4,5,12,13]){
 assert.deepEqual(branches[id].map(d=>d.passive).sort(),[0,1,2,3,4,5])
 for(let passive=0;passive<6;passive++){
  const g=create(Math.min(2,id))
  g.levels.fill(0);g.levels[id]=3;g.levels[6+passive]=1
  g.reward(chestTier-1);assert.equal(g.evolutions.size,0)
  g.reward(chestTier)
  assert(g.evolutions.has(id));assert.equal(g.links.cores,0)
  const route=g.recipe(id)
  assert.equal(route,recipeFor(id,passive))
  assert.equal(g.links.blooms.at(-1).kind,'evolve')
  const first=dummy(g,83,0)
  const targets=[first]
  for(let x=-230;x<230;x+=40)for(let y=-168;y<=168;y+=42)targets.push(dummy(g,x,y))
  const hidden=dummy(g,97,1)
  hidden.readyAt=Infinity
  // Fire through real weapons, movement and fuses, not the route compiler.
  let active=false,damage=false
  const original=g.circuit.resonate.bind(g.circuit)
  g.circuit.resonate=(e,d)=>{original(e,d);assert(e!==hidden);damage||=d>0}
  for(let j=0;j<125;j++){
   g.t+=dt
   g.attack(dt,first);g.signature.advance(g,dt);g.field.advance(g,dt)
   g.links.advance(g)
   active||=g.links.pulses.some(p=>p.shape===route.shape&&p.weapon===id&&p.passive===passive)
  }
  assert(active&&damage,route.name+' must change real hits')
  assert.equal(hidden.hp,hidden.max)
  assert(targets.every(e=>Number.isFinite(e.hp)))
  g.t+=3;g.links.advance(g);assert.equal(g.links.pulses.length,0)
 }
}
for(let h=0;h<3;h++){
 const g=create(h)
 for(let n=0;n<6;n++)g.reward(chestTier)
 assert.equal(g.links.cores,3)
 const ids=[h,3,4]
 for(const id of ids)while(g.levels[id]<3)g.choose(id)
 assert.equal(g.evolutions.size,0)
 for(let i=6;i<9;i++){g.spawnKit(i,g);g.pickupKits(dt)}
 assert.equal(g.links.cores,0);assert.equal(g.evolutions.size,3)
 const names=new Set()
 for(const id of ids){
  assert(!g.links.select(g,id,5))
  for(const p of [0,1,2]){
   g.links.select(g,id,p);names.add(g.recipe(id).name)
   assert.equal(g.recipe(id).passive,p)
  }
 }
 assert.equal(names.size,9)
 assert.deepEqual(g.levels.slice(6,12),[1,1,1,0,0,0])
 assert.equal(g.links.cores,0)
 assert(!g.links.select(g,13,0))
 assert(!g.links.select(g,(h+1)%3,0))
 assert(!g.links.select(g,6,1))
 assert.deepEqual(weaponIds(h).filter(i=>i<3),[h])
}
console.log('Hunt milestones, 9 boss boundaries, 48 distinct weapon routes, 3×3 switching, retained XP and receipt caps passed')

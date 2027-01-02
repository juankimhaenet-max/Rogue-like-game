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
assert.equal(mod.exports.allCombos.length,75)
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
 while(g.levels[h]<3)g.choose(h)
 assert.equal(g.evolutions.size,0,'a single weapon needs a partner or passive')
 for(const id of ids.slice(1))while(g.levels[id]<3)g.choose(id)
 assert.equal(g.evolutions.size,3)
 assert(ids.every(id=>g.recipe(id).partner!==undefined),'other weapons can supply the link without passive drops')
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
// The pack clock never replaces the 3,000-kill gate or awards kills. A
// single frame cannot spawn the entire wave on top of the player.
{
 const g=create(1)
 g.kills=2740;g.event=events.length-1
 g.evolutions.add(1)
 let peak=0
 for(let i=0;i<1800;i++){
  g.t+=dt
  const was=g.enemies.length
  g.wave(dt)
  peak=Math.max(peak,g.enemies.length-was)
  assert(g.enemies.length<=rules.cap)
  for(const e of g.enemies.slice(was)){
   assert(!g.canHit(e))
   assert(Math.hypot(e.x-g.x,e.y-g.y)>220)
  }
 }
 assert(peak>1&&peak<=16)
 assert(g.enemies.length>=430&&!g.duel)
 assert.equal(g.kills,2740)
}
{
 const g=create(),credit=n=>{for(let i=0;i<n;i++)g.hunt.credit(g)}
 const {target,rearm,window,guard}=rules.chain
 credit(target);assert.equal(g.circuit.shield,0)
 g.evolutions.add(0)
 credit(target-1);assert.equal(g.circuit.shield,0)
 g.t+=window+dt;credit(1);assert.equal(g.circuit.shield,0)
 credit(target-1);assert.equal(g.circuit.shield,g.max*guard)
 g.circuit.shield=0;g.t+=rearm-dt;credit(target);assert.equal(g.circuit.shield,0)
 g.t+=2*dt;credit(1);assert.equal(g.circuit.shield,g.max*guard)
 g.t+=rearm;g.circuit.shield=g.max*.3;credit(target);assert.equal(g.circuit.shield,g.max*.3)
 g.circuit.shield=0;g.target=500;credit(target);assert.equal(g.circuit.shield,0)
 g.target=0;g.kills=huntGoal;g.event=events.length-1;g.wave()
 credit(target);assert.equal(g.circuit.shield,0)
}
// All ordered active pairs, with no passive and with each optional lens.
// Drive actual attack entry points and test the geometry, not only the name.
const {activeRoutes,routeIngredient,routeKey,allCombos}=mod.exports
const arsenal=[0,1,2,3,4,5,12,13]
const expected=arsenal.flatMap(w=>arsenal.filter(i=>i!==w&&(w>=3||i>=3)).map(i=>w+'-'+i))
assert.deepEqual(activeRoutes.map(r=>r.weapon+'-'+r.partner),expected)
assert.equal(new Set([...book,...activeRoutes].map(d=>d.name)).size,98)
const geometry=new Set()
for(const route of activeRoutes){
 const {weapon:id,partner}=route,hero=id<3?id:partner<3?partner:0
 const key=routeKey(route)
 assert.equal(recipeFor(id,key),route)
 assert.equal(routeIngredient(route),partner)
 for(let lens=-1;lens<6;lens++){
  const g=create(hero)
  g.levels.fill(0);g.levels[id]=3;g.links.cores=1
  assert(!g.links.select(g,id,key))
  g.levels[partner]=1;g.cd[partner]=200
  if(lens>=0){
   assert(!g.links.select(g,id,key,lens))
   g.levels[6+lens]=1
  }
  assert(g.links.select(g,id,key,lens),route.name)
  assert.equal(g.links.cores,0)
  assert.equal(g.recipe(id),route)
  const visible=dummy(g,89,0),unsafe=dummy(g,92,0),far=dummy(g,480,9)
  unsafe.readyAt=Infinity
  for(let i=0;i<10;i++)dummy(g,84+(i%4)*37,(i%3-1)*38)
  g.attack(dt,visible)
  const parts=g.links.pulses.slice()
  assert(parts.length>0,route.name)
  assert(parts.every(p=>p.cast.element===lens&&p.shape===route.shape&&p.weapon===id))
  assert.equal(g.signature.casts.length+g.shots.length+g.zones.length+g.field.discs.length+g.field.rockets.length+g.field.traces.length,0)
  if(lens===-1)geometry.add(parts.map(p=>[p.motion,p.r,p.width,p.a,p.born,p.travel,p.spin].join('/')).join('|'))
  for(let n=0;n<81;n++){
   g.t+=dt;g.signature.advance(g,dt);g.field.advance(g,dt);g.links.advance(g)
  }
  assert.equal(g.links.pulses.length,0)
  assert(visible.hp<visible.max,route.name+' did not contact the original target')
  assert.equal(unsafe.hp,unsafe.max)
  assert.equal(far.hp,far.max)
  const cd=g.cd[id]
  assert(!g.links.select(g,id,key,lens))
  assert(!g.links.select(g,id,6+id))
  assert(!g.links.select(g,id,key,6))
  if(lens>=0){
   assert(g.links.select(g,id,lens))
   assert.equal(g.links.lenses.has(id),false)
   assert.equal(g.recipe(id).partner,undefined)
  }
  assert.equal(g.levels[partner],1)
  assert.equal(g.cd[id],cd)
  assert.equal(g.evolutions.size,1)
  assert.equal(g.links.cores,0)
 }
}
assert.equal(geometry.size,50,'every ordered pair needs a distinct moving hit pattern')
{
 const g=create(0)
 g.levels[0]=g.levels[1]=g.levels[3]=3
 assert(!g.links.select(g,1,9),'cannot use another pilot’s primary')
 assert(!g.links.select(g,3,7),'cannot use another pilot as a partner')
 g.levels[6]=1;g.links.cores=1
 assert(g.links.select(g,0,9,0))
 g.attack(dt,dummy(g,69,0))
 const old=g.links.pulses[0].cast
 assert(g.links.select(g,0,0))
 assert.equal(old.element,0)
 assert.equal(old.shape,'pair-0-3')
 assert.equal(g.links.pulses[0].cast,old)
 g.links.reset()
 assert.equal(g.links.pulses.length,0)
 assert.equal(g.recipe(0).name,recipeFor(0,0).name)
}
// Event-driven card transformations must not recurse through the primary hit
// table, hit a pending enemy, or leave a permanent projectile on screen.
const phrases=new Set()
for(const [i,r] of allCombos.entries()){
 const h=Math.max(0,mod.exports.fieldSkills[r.a].owner,mod.exports.fieldSkills[r.b].owner)
 const g=create(h),target=dummy(g,101,0),hidden=dummy(g,90,0)
 hidden.readyAt=Infinity
 const around=[]
 for(let x=-185;x<240;x+=37)for(let y=-174;y<181;y+=39)around.push(dummy(g,x,y))
 g.circuit.profile.draws.shared.fill(1)
 assert(!g.links.fuse(g,i,target,36))
 for(let j=0;j<mod.exports.comboRank(i);j++)g.circuit.take(r.a,true)
 g.circuit.take(r.b,true)
 assert(g.circuit.evo.has(i),r.name)
 assert(g.links.fuse(g,i,target,36))
 const length=g.links.pulses.length
 assert(length>0,r.name)
 phrases.add(g.links.pulses.map(p=>[p.motion,p.a,p.r,p.width,p.born,p.travel].join('/')).join('|'))
 g.links.fuse(g,i,target,36)
 assert.equal(g.links.pulses.length,length)
 const shots=g.circuit.shots
 for(let n=0;n<94;n++){g.t+=dt;g.links.advance(g)}
 assert.equal(g.links.pulses.length,0)
 assert.equal(g.circuit.shots,shots)
 assert.equal(hidden.hp,hidden.max)
 assert(around.some(e=>e.hp<e.max),r.name)
}
assert.equal(phrases.size,75)
console.log('Passed 48 passive evolutions, 50 ordered active fusions × 7 lens configurations and 75 card transformations')

import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
const entries=['game','meta','domain/powerGrid','domain/powerRoute','domain/campaign','domain/outage','domain/encounter','application/expedition','application/sortie','infrastructure/profileCodec','domain/autoEquip','domain/relics','domain/pilotGrowth','domain/progression']
const code=await build({stdin:{contents:entries.map(p=>"export * from './src/"+p+"'").join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
let seed=42
const rng=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
Math.random=rng
new Function('module','require',code.outputFiles[0].text)(mod,()=>({}))
const m=mod.exports
const {Game,Bot,initial}=m,dt=1/60
const reload=s=>m.migrate(m.encode(s))
const play=s=>new Game(s.up,()=>{},s.run.pilot,0,s)
const legacy=initial()
delete legacy.armory;delete legacy.journey;legacy.version=6
Object.assign(legacy.run,{primary:[1,3,4],weapon:3,skills:[1,2,3],trainingTarget:9,research:[10,20,201]})
legacy.vault=[{lv:1,rank:0}];legacy.active=[0]
const updated=reload(legacy)
assert.deepEqual(updated.legacyVault.active,[0])
assert.deepEqual(updated.legacyVault.fieldRelics,[])
assert(updated.vault.every(v=>v.copies===0))
assert.equal(updated.armory.parts,24)
for(const k of ['primary','skills','weapon','trainingTarget','research'])assert(!(k in updated.run))
assert.deepEqual(reload(updated).armory,updated.armory)
assert.throws(()=>reload({...updated,armory:{...updated.armory,parts:-1}}))
assert.throws(()=>reload({...updated,armory:{...updated.armory,levels:[0,0,31]}}))
const saved=initial()
saved.smith.scrolls.fill(500);saved.gold=50000;saved.alloy=5000;saved.core=20
const all=Array.from({length:9},(_,i)=>m.give(saved,i,i))
for(let i=0;i<all.length;i++)for(let lv=all[i].lv+1;lv<=i+1;lv++)assert(m.upgrade(saved,all[i],lv))
const value=JSON.stringify(saved)
saved.load[0]=all[0].uid
all[1].lock=true;all[2].lock=true
for(const g of all.slice(0,3)){
 const before=JSON.stringify(saved)
 assert(!m.dismantle(saved,[all[4],g]))
 assert.equal(JSON.stringify(saved),before)
}
const free=JSON.parse(value)
assert(!m.dismantle(free,[free.bag[0],free.bag[0]]))
assert(!m.dismantle(free,[all[0]]))
assert(m.dismantle(free,free.bag))
assert.deepEqual([free.bag.length,free.gold,free.alloy,free.core,free.armory.parts],[0,saved.gold+2555,saved.alloy,20,260])
assert.deepEqual(free.smith.levels.slice(0,2),[6,9])
assert.deepEqual(free.smith.scrolls.slice(0,2),[500-m.price(6).scrolls+126,500-m.price(9).scrolls+896])
assert(!m.dismantle(free,all))
assert.deepEqual(reload(free).armory,free.armory)
assert(!m.forgeWeapon(free))
free.run.best=3
assert(!m.forgeWeapon(free,1))
assert(!m.forgeWeapon(free,99))
free.armory.parts=50000
for(let n=0;n<30;n++){
 const price=m.weaponPrice(n),now=free.armory.parts
 assert(price>0)
 assert(m.forgeWeapon(free))
 assert.equal(free.armory.parts,now-price)
}
assert(!m.forgeWeapon(free))
assert.deepEqual(reload(free).armory.levels,[30,0,0])
assert.equal(m.hasteBonus(30),12)
assert.equal(m.weaponDamage(30),45)
for(let h=0;h<3;h++){
 const s=initial()
 s.run.pilot=h;s.characters=m.heroes.map(v=>v.name)
 for(let i=1;i<6;i++){
  s.crew[h].lv=m.milestones[i]-1
  s.run.best=m.gates.auto[i]
  assert.equal(m.unlockedCount(s),i)
  s.crew[h].lv++
  s.run.best--
  assert.equal(m.unlockedCount(s),i)
  s.run.best++
  assert.equal(m.unlockedCount(s),i+1)
 }
 assert.equal(m.upcoming(s),undefined)
 s.run.cleared=179
 const field=play(s),f=m.encounter(s)
 const original=f.g.weaponScale
 const target=f.g.enemies[0]
 target.hp=target.max=1e8;f.g.god=true
 const hits=[],cast=f.g.circuit.hit.bind(f.g.circuit)
 f.g.circuit.hit=(enemy,power,kind)=>{hits.push([f.g.t,power]);return cast(enemy,power,kind)}
 for(let t=0;t<17*60;t++)f.tick(dt)
 for(let i=1;i<6;i++){
  const time=f.auto.last[i],move=f.auto.kit[i]
  assert(Number.isFinite(time))
  assert(hits.some(([t,p])=>t>=time&&t<time+.7&&p>0),move.name)
  assert(f.auto.remaining(i)>=0)
 }
 assert(target.hp<target.max)
 const beat=f.auto.last.slice()
 s.armory.levels[h]=30;m.refreshEquipment(s)
 assert.equal(m.encounter(s),f)
 assert.deepEqual(f.auto.last,beat)
 assert(Math.abs(f.g.weaponScale/original-1.45)<1e-7)
 const g=play(s)
 assert.deepEqual(g.circuit.v,field.circuit.v)
 assert.equal(g.circuit.pulseInterval,field.circuit.pulseInterval)
 assert.equal(g.signature.remaining(g),field.signature.remaining(field))
 assert.equal(g.weaponScale,field.weaponScale)
 assert(g.circuit.rank.every(n=>!n))
}
console.log('PASS · one-time training conversion, protected salvage, refund arithmetic, weapon caps, all 18 moves and mode isolation')

import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
const code=await build({stdin:{contents:['game','meta','application/expedition','application/sortie','domain/encounter','domain/pilotGrowth','domain/outage','presentation/skillText'].map(f=>"export * from './src/"+f+"'").join(';'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
new Function('module','require',code.outputFiles[0].text)(mod,()=>({}))
const m=mod.exports
let seed=42
Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)

for(const cleared of [0,4]){
 const s=m.initial()
 s.run.cleared=s.run.best=cleared
 const f=m.encounter(s)
 m.advance(s,2.6)
 const g=f.g
 assert(s.run.progress>0)
 const snapshot=()=>[g.t,g.kills,s.run.progress,s.run.attempt,g.x,g.enemies[0].hp,f.spawned,f.windup,g.signature.burstAt,g.cd.slice()]
 const original=snapshot(),target=g.enemies[0]
 g.hp=g.max-23
 for(let i=0;i<6;i++){
  s.up[i]++
  m.refreshEquipment(s)
  assert(m.encounter(s)===f,'upgrade '+i+' restarted stage '+(cleared+1))
  assert.deepEqual(snapshot(),original)
  assert(g.enemies[0]===target)
  assert.equal(g.max-g.hp,23)
 }
 assert.equal(g.max,110)
 const reference=()=>new m.Encounter(structuredClone(s)).g
 const compareBuild=()=>{
  const expected=reference()
  assert.deepEqual(g.levels,expected.levels)
  assert.deepEqual(g.circuit.v,expected.circuit.v)
  assert.deepEqual(g.circuit.rank,expected.circuit.rank)
  assert.equal(g.max,expected.max)
  assert.equal(g.weaponScale,expected.weaponScale)
  assert.deepEqual(snapshot(),original)
  assert(m.encounter(s)===f)
 }
 const gear=m.give(s,56,4)
 s.load[0]=gear.uid
 m.refreshEquipment(s)
 compareBuild()
 const hp=g.hp
 m.refreshEquipment(s)
 assert.equal(g.hp,hp)
 s.gold=1000;s.alloy=100;s.armory.parts=10
 const damage=g.weaponScale
 assert.equal(m.forgeWeapon(s),cleared>=3)
 m.refreshEquipment(s);compareBuild()
 assert.equal(g.weaponScale>damage,cleared>=3)
 for(let i=0;i<2;i++)assert(m.train(s,0,'lv'))
 m.refreshEquipment(s);compareBuild()
 m.accrue(s,306)
 assert.equal(g.circuit.rank[1],0)
 compareBuild()
 const manual=new m.Game(s.up,()=>{},0,0,s)
 assert.equal(manual.circuit.rank[1],0)
 assert(!('trainingTarget' in s.run))
 g.hp=0;f.retry=2
 s.up[1]++
 m.refreshEquipment(s)
 assert.equal(g.hp,0)
 assert.equal(f.retry,2)
}
console.log('PASS · upgrades, equipment, forging and retries keep the live encounter intact')

for(const autoFuse of [false,true]){
 const s=m.initial()
 s.autoFuse=autoFuse
 // Auto-fusion preserves slot levels, worn items, presets and locks.
 s.smith.levels[0]=1
 const kept=Array.from({length:3},()=>m.give(s,0))
 s.load[0]=kept[0].uid;s.presets[1]=[kept[1].uid];kept[2].lock=true
 for(let i=0;i<3;i++)m.give(s,0)
 const first=s.next
 const g=new m.Game(s.up,()=>{},0,0,s)
 g.t=123;g.gold=43;g.elite=2;g.kills=480
 const report=m.settleSortie(s,g)
 assert.equal(report.gains.gold,s.gold)
 assert.equal(report.gains.blue,s.alloy)
 assert.equal(report.gains.red,s.core)
 assert.equal(report.gains.xp,s.run.xp)
 assert(report.gains.items>=7)
 assert.equal(report.gains.items+report.gains.fused,s.next-first)
 assert.equal(report.gains.fused>0,autoFuse)
 assert(kept.every(x=>s.bag.includes(x)&&x.lv===1))
 assert(s.bag.filter(g=>m.gear[g.id].slot===0).every(x=>x.lv===1))
 assert.equal(s.smith.levels[0],1)
 assert.equal(m.settleSortie(s,g),undefined)
}
console.log('PASS · actual settlement protecting three equipped, saved and locked items and a single receipt')

// A fractional pet rank must improve the next volley, not disappear on rounding.
const supportDamage=[]
for(let rank=1;rank<=3;rank++){
 const s=m.initial(),g=new m.Game(s.up,()=>{},0,0,s)
 for(let n=0;n<rank;n++)g.choose(m.skillOffset+29)
 const e=new m.Bot(0,0)
 e.hp=e.max=1000
 g.enemies=[e];g.circuit.update(.01,e)
 supportDamage.push(1000-e.hp)
}
assert.deepEqual(supportDamage,[17,25.5,38.25])
console.log('PASS · each support aircraft rank increases volley damage')

for(const d of m.skills)for(const cap of [3,5]){
 const labels=Array.from({length:cap},(_,i)=>m.skillText(d.id,i+1,cap))
 assert(labels.every(t=>t&&!/NaN|undefined/.test(t)),d.name)
 assert.notEqual(labels[0],labels.at(-1),d.name)
}
assert.match(m.skillText(29,2,3),/25\.5/)
assert.match(m.skillText(26,3,3),/61%/)
assert.match(m.skillText(26,3,5),/53%/)
console.log('PASS · 40 descriptions for 3 sortie ranks and 5 training ranks')

for(let hero=0;hero<3;hero++){
 const s=m.initial()
 const g=new m.Game(s.up,()=>{},hero,0,s)
 g.levels[3]=1
 if(hero===2)g.levels[0]=0
 for(const lv of [2,4]){
  g.lv=lv;g.reward()
  assert.equal(g.choices[0],hero,'starter upgrade missing or misplaced')
  assert.equal(g.choices.length,3)
  assert.notEqual(g.choices[0],g.choices[1])
  g.choose(hero)
 }
 g.lv=6;g.reward()
 assert(!g.choices.includes(hero))
 assert(g.choices.every(i=>i>=3||i===hero))
}
console.log('PASS · every pilot can choose their own weapon at both opening upgrades')

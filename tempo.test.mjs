import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url)
const {build}=createRequire(require.resolve('vite'))('esbuild')
const code=await build({stdin:{contents:"export * from './src/meta';export * from './src/game';export * from './src/domain/encounter'",resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
let seed=0
Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
new Function('module','require',code.outputFiles[0].text)(mod,()=>({}))
const m=mod.exports
for(let hero=0;hero<3;hero++)for(let run=0;run<3;run++){
 seed=42+run
 const g=new m.Game([0,0,0,0,0,0],()=>{},hero)
 let last=-10,count=0,singles=0,passives=0
 for(let i=0;i<60*420&&g.hp>0&&!g.won;i++){
  g.tick(1/60,Math.cos(g.t*.6),Math.sin(g.t*.6))
  if(g.choices.length){
   assert(g.t-last>=9.99)
   last=g.t;count++
   const options=g.choices
   assert(options.every(id=>id>=m.skillOffset?g.circuit.allowed(id-m.skillOffset):g.lv%2===0&&m.weaponIds(hero).includes(id)&&g.levels[id]<3))
   assert(g.activeSkills.length<=2)
   assert(options.length>=2&&options.length<=4)
   assert.equal(new Set(options).size,options.length)
   if(options.length===1)singles++
   g.choose(options[0])
  }
  if(i===17999)passives=g.levels.slice(6,12).reduce((a,b)=>a+b)
 }
 assert(g.levels.every(n=>n<=3)&&g.circuit.rank.every(n=>n<=3))
 if(hero===2)assert(!g.levels[0])
 console.log(hero,run,Math.round(g.t),g.won,g.lv,count,singles,g.evolutions.size,passives,g.kills)
}
const manual=new m.Game([0,0,0,0,0,0],()=>{})
manual.levels[0]=2;manual.levels[6]=1;manual.reward(10)
assert(!manual.evolved)
manual.choose(0);manual.reward(10)
assert(manual.evolved)
manual.choose(0);assert.equal(manual.levels[0],3)
const s=m.initial()
s.crew[0].lv=20;s.armory.levels[0]=30
assert.equal(m.encounter(s).g.circuit.rank[0],0)
assert.equal(m.encounter(s).auto.kit.length,6)
assert.equal(manual.circuit.rankCap,3)
for(const c of m.combos){
 const b=new m.Game(s.up,()=>{}).circuit
 for(let j=0;j<3;j++)assert(b.take(c.a,true))
 assert(!b.take(c.a,true))
 b.take(c.b,true)
 assert(b.evo.has(m.combos.indexOf(c)))
}

const loot=new m.Game(s.up,()=>{})
for(let i=0;i<6;i++){
 loot.spawnKit(i+6,loot)
 loot.pickupKits(1/60)
 assert.equal(loot.pickups.length,0)
 assert.equal(loot.bursts.length,1)
 assert(loot.notice.includes(m.items[i+6].name))
 assert.equal(loot.levels[i+6],1)
 loot.t++
 loot.pickupKits(1/60)
 assert.equal(loot.bursts.length,0)
}

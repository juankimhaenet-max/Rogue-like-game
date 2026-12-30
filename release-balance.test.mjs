import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url)
const {build}=createRequire(require.resolve('vite'))('esbuild')
const code=await build({stdin:{contents:"export * from './src/meta';export * from './src/application/expedition';export * from './src/domain/encounter';export * from './src/infrastructure/profileCodec'",resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
new Function('module','require',code.outputFiles[0].text)(mod,()=>({}))
const m=mod.exports
let seed=42
Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const legacy=m.migrate(JSON.stringify({wild:17,alloy:3,core:11,crew:[{frag:2}],vault:[{frag:9}],up:[1,1]}))
assert.equal(legacy.alloy,31)
assert.equal(legacy.vault.length,12)
assert.deepEqual(m.migrate(m.encode(legacy)),legacy)
for(const row of [{id:88,uid:1,rank:1,lv:0},{id:1,uid:1,rank:17,lv:0}]){
 assert.throws(()=>m.migrate(JSON.stringify({bag:[row]})))
}
const combat=m.initial(),f=m.encounter(combat)
m.advance(combat,.05)
combat.up[2]++
m.refreshEquipment(combat)
assert.equal(f,m.encounter(combat))
for(let tier=0;tier<3;tier++)for(let pilot=0;pilot<3;pilot++){
 const s=m.initial()
 s.run.pilot=pilot
 if(tier){
  s.run.xp=tier===1?25000:150000
  for(let i=0;i<8;i++){
   const piece=m.give(s,i*6+pilot,2*tier)
   piece.lv=5*tier;s.load[i]=piece.uid
  }
  s.up.fill(8*tier)
  s.crew[pilot].lv=tier*8
  s.armory.levels[pilot]=tier*6
 }
 for(let t=0;t<18000&&s.run.cleared<300;t++){
  m.advance(s,.25)
  if(s.run.stuck)break
 }
 assert(Number.isInteger(s.run.cleared)&&s.run.cleared>=0&&s.run.cleared<=300)
 if(!process.argv.includes('--functional')){
  if(tier===0)assert(s.run.cleared>=9&&s.run.cleared<20)
  if(tier===2)assert.equal(s.run.cleared,300)
  if(tier===1)assert(s.run.cleared>=240&&s.run.cleared<300)
 }
 console.log({tier,pilot,cleared:s.run.cleared,seconds:s.run.seconds,level:m.status(s).lv})
}

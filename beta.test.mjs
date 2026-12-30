import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
const code=await build({stdin:{contents:['meta','application/betaShop','infrastructure/profileCodec'].map(f=>"export * from './src/"+f+"'").join(';'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
new Function('module','require',code.outputFiles[0].text)(mod,()=>({}))
const m=mod.exports
const now=new Date(2026,11,17,11),tomorrow=new Date(2026,11,18,12)
const s=m.migrate(JSON.stringify({gold:13}))
const baseline=structuredClone(s)
assert(!m.redeem(s,'bad',now))
assert(!m.redeem(s,'track-0-free',now))
assert.deepEqual(s,baseline)
s.best=31
assert(!m.redeem(s,'track-0-plus',now))
assert(m.redeem(s,'track-0-free',now))
assert(!m.redeem(s,'track-0-free',tomorrow))
for(const item of m.products){
 const before=structuredClone(s)
 assert(m.redeem(s,item.id,now))
 const saved=m.migrate(m.encode(s))
 assert.deepEqual(saved,s)
 assert(!m.redeem(saved,item.id,now))
 assert.equal(saved.gold,before.gold+item.gold)
 assert.equal(saved.alloy,before.alloy+item.blue)
 assert.equal(saved.core,before.core+item.red)
 assert.equal(!!m.redeem(saved,item.id,tomorrow),item.daily)
}
assert(m.redeem(s,'track-0-plus',now))
assert(!m.redeem(s,'track-0-plus',tomorrow))
s.run.best=1500;s.best=380;s.wins=2;s.seconds=3200
for(let i=1;i<m.passSteps.length;i++)for(const track of ['free','plus']){
 const id='track-'+i+'-'+track
 assert(m.redeem(s,id,now))
 assert(!m.redeem(m.migrate(m.encode(s)),id,tomorrow))
}
const bad=m.migrate(JSON.stringify({...s,beta:{unlocked:'yes',claims:['bad',false],daily:12}}))
assert(!bad.beta.unlocked)
assert(!bad.beta.claims.length)
console.log('PASS · zero-charge beta, limits, save migration, pass gates, persistence and idempotency')

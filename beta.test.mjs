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
 assert.equal(saved.gold,before.gold+m.priced(before,item.id).gold)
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

// Repeatable beta purchases must not consume a claim or grant a pass.
const wallet=m.initial()
const totals=p=>[p.gold,p.alloy,p.core,p.relicTickets]
assert.deepEqual(totals(wallet),[0,0,0,0])
assert.deepEqual(m.cashPacks.map(p=>p.won),[0,0,0])
for(const id of ['cash-gold','cash-blue','cash-red']){
 assert(m.redeem(wallet,id,now))
 assert(m.redeem(wallet,id,now))
}
assert.deepEqual(totals(wallet),[2*240*12,2000,4000,0])
assert.deepEqual(wallet.beta.claims,[])
assert(!wallet.beta.unlocked&&!wallet.beta.daily)
assert.deepEqual(m.migrate(m.encode(wallet)),wallet)
const limit={...wallet,gold:Number.MAX_SAFE_INTEGER}
assert(!m.redeem(limit,'cash-gold',now))
assert.equal(limit.gold,Number.MAX_SAFE_INTEGER)
wallet.core=1999
const low=structuredClone(wallet)
assert(!m.redeem(wallet,'ticket-red-10',now))
assert.deepEqual(wallet,low)
wallet.core=2000
assert(m.redeem(wallet,'ticket-red-10',now))
assert.deepEqual(totals(wallet),[2*240*12,2000,0,10])
assert.equal(wallet.beta.history[0].paidRed,2000)
for(const id of ['ticket-cash-10','ticket-cash-1'])assert(m.redeem(wallet,id,now))
assert.deepEqual(totals(wallet),[2*240*12,2000,0,21])
assert.deepEqual(m.migrate(m.encode(wallet)),wallet)
const old=m.restoreBeta({history:['ticket-red-10','ticket-red-1'].map(id=>({id,at:+now}))})
assert.deepEqual(old.history.map(r=>r.paidRed),[27,3])
for(let i=0;i<40;i++)assert(m.redeem(wallet,'cash-red',now))
assert.equal(wallet.beta.history.length,36)
assert.deepEqual(m.migrate(m.encode(wallet)),wallet)
console.log('PASS · zero-charge packs, exchange rates, historical receipts, limits, persistence and pass gates')

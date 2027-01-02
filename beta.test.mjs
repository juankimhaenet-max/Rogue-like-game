import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
const code=await build({stdin:{contents:['meta','application/betaShop','infrastructure/profileCodec','application/growth','domain/relics'].map(f=>"export * from './src/"+f+"'").join(';'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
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
// A pack count is never a multiplier on a daily, one-time or pass claim.
const bulk=m.initial(),backup=structuredClone(bulk)
for(const id of ['cash-gold','cash-blue','cash-red','ticket-cash-10']){
 for(const q of [-1,0,.5,NaN,Infinity,'5',null,101,Number.MAX_SAFE_INTEGER]){
  assert(!m.redeem(bulk,id,now,0,q),id+' '+q)
 }
}
for(const id of ['pass','starter','style-ink','supplies','collect','track-0-free'])assert(!m.redeem(bulk,id,now,0,2))
assert.deepEqual(bulk,backup)
assert.equal(m.orderLimit(bulk,'cash-blue'),100)
assert.equal(m.orderLimit(bulk,'ticket-red-1'),0)
assert.equal(m.redeem(bulk,'cash-blue',now,0,100).blue,100000)
assert.equal(m.redeem(bulk,'cash-red',now,0,3).red,6000)
assert.equal(m.orderLimit(bulk,'ticket-red-10'),3)
const prior=structuredClone(bulk)
assert(!m.redeem(bulk,'ticket-red-10',now,0,4))
assert(!m.rewardTransaction(bulk,()=>false,()=>m.redeem(bulk,'ticket-red-10',now,0,3)))
assert.deepEqual(bulk,prior)
assert(m.redeem(bulk,'ticket-red-10',now,0,3))
assert.equal(bulk.beta.history.at(0).paidRed,6000)
assert.equal(m.orderLimit(bulk,'ticket-cash-10'),63)
assert(!m.redeem(bulk,'ticket-cash-10',now,0,64))
assert(m.redeem(bulk,'ticket-cash-10',now,0,63))
assert.equal(m.orderLimit(bulk,'ticket-cash-1'),0)
assert(!m.redeem(bulk,'ticket-cash-1',now))
const quoted=m.priced(bulk,'cash-gold').gold
assert.equal(m.redeem(bulk,'cash-gold',now,0,7).gold,7*quoted)
bulk.run.best=27;bulk.run.cleared=27
assert(m.priced(bulk,'cash-gold').gold>quoted)
const restored=m.migrate(m.encode(bulk))
assert.equal(restored.beta.history.length,5)
assert.equal(m.recordedValue(restored.beta.history.at(0)).gold,quoted*7)
assert.equal(m.recordedValue(restored.beta.history.at(-1)).blue,100000)
assert.deepEqual(totals(restored),[7*quoted,100000,0,660])
assert.equal(restored.growth.lab,false)
assert.deepEqual(restored.beta,bulk.beta)
const near=m.initial()
near.alloy=Number.MAX_SAFE_INTEGER-2100
assert.equal(m.orderLimit(near,'cash-blue'),2)
assert(!m.redeem(near,'cash-blue',now,0,3))
assert(m.redeem(near,'cash-blue',now,0,2))
assert.equal(near.alloy,Number.MAX_SAFE_INTEGER-100)
assert.equal(m.orderLimit(near,'cash-blue'),0)
console.log('PASS · zero-charge packs, bulk limits, rollback, exchange rates, receipt migration, persistence and pass gates')

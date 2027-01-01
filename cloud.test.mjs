import assert from 'node:assert/strict'
import {createRequire} from 'node:module'

const require = createRequire(import.meta.url)
const {build} = createRequire(require.resolve('vite'))('esbuild')
const compiled = await build({stdin:{contents:"export * from './src/cloud';export {initial} from './src/meta';export {summon} from './src/application/summon';export {drawRelics} from './src/application/relicDraw';export {rankStore,rankId} from './src/infrastructure/ranking'",resolveDir:process.cwd()},bundle:true,write:false,format:'cjs'})
const mod = {exports:{}}
new Function('module', compiled.outputFiles[0].text)(mod)
const {AccountSave, SaveConflict, initial, summon, drawRelics} = mod.exports

const storage = new Map()
globalThis.localStorage = {
 getItem:key=>storage.get(key)??null,
 setItem:(key,value)=>storage.set(key,String(value)),
 removeItem:key=>storage.delete(key),
}
const remote = new Map()
let offline = false
const client = {
 read: async uid=>remote.get(uid)??null,
 async write(uid,expected,payload){
 await new Promise(resolve=>setTimeout(resolve,0))
 if(offline)throw Error('offline')
 assert.equal(typeof payload,'string')
 if((remote.get(uid)?.revision??0)!==expected)throw new SaveConflict()
 remote.set(uid,{revision:expected+1,payload})
 return expected+1
 },
}
const a = new AccountSave(client,{uid:'alice'})
const b = new AccountSave(client,{uid:'bob'})
const guest = {...initial(),gold:350,wins:4,characters:['라온','노크']}
guest.run.outage={difficulty:0,boss:5,cycle:0,count:2,sortie:'cloud-cut'}
localStorage.setItem('ag1',JSON.stringify(guest))
localStorage.setItem('agTest',JSON.stringify({...guest,gold:999}))
a.stage(guest,0)
const first=a.flush()
a.stage({...guest,gold:400},0)
await first
assert.equal(a.revision,2)
assert.equal(a.useRemote(await a.read()).gold,400)
assert.deepEqual(a.useRemote(await a.read()).run.outage,guest.run.outage)
assert.equal(await b.read(),null)
assert.equal(JSON.parse(localStorage.getItem('ag1')).gold,350)
assert.equal(JSON.parse(localStorage.getItem('agTest')).gold,999)

offline=true
a.stage({...guest,gold:450},a.revision)
await assert.rejects(a.flush(),/offline/)
assert.equal(JSON.parse(a.pending.payload).gold,450)
offline=false
const resumed=new AccountSave(client,{uid:'alice'})
await resumed.flush()
assert.equal(JSON.parse((await resumed.read()).payload).gold,450)
assert.deepEqual(resumed.useRemote(await resumed.read()).run.outage,guest.run.outage)

await client.write('alice',resumed.revision,JSON.stringify({...guest,gold:500}))
resumed.stage({...guest,gold:600},resumed.revision)
await assert.rejects(resumed.flush(),SaveConflict)
assert(resumed.conflict)
assert.equal(JSON.parse((await resumed.read()).payload).gold,500)
assert.equal(resumed.useRemote(await resumed.read()).gold,500)
assert.equal(JSON.parse(localStorage.getItem(resumed.key+':backup')).gold,600)
assert.equal(resumed.pending,null)
// Reload a pre-draw account, queue four purchases while offline, then
// recover the journal on a new client. Loading it twice must not re-award.
const old=initial()
delete old.draws
old.core=4000;old.relicTickets=10
await client.write('bob',0,JSON.stringify(old))
const player=b.useRemote(await b.read())
const stage=()=>{b.stage(player,b.revision);return true}
offline=true
assert(drawRelics(player,10,stage,()=>.995))
assert(summon(player,'crew',10,stage,()=>.98))
assert(summon(player,'skill',10,stage,()=>.64))
assert(summon(player,'gear',10,stage,()=>.992))
await assert.rejects(b.flush(),/offline/)
offline=false
const recovered=new AccountSave(client,{uid:'bob'})
await recovered.flush()
assert.equal(recovered.pending,null)
for(let i=0;i<2;i++){
 const other=new AccountSave(client,{uid:'bob'})
 const restored=other.useRemote(await other.read())
 for(const key of ['crew','characters','draws','bag','next','vault','relicLog','relicTickets','core'])
  assert.deepEqual(restored[key],player[key],key)
 assert.equal(restored.core,800)
 assert.equal(restored.relicTickets,0)
}
assert.equal(resumed.useRemote(await resumed.read()).core,0)
// The first attempt reached the server, but the acknowledgement was lost.
// Subsequent local rounds coalesce to the latest reward without skipping a
// revision, duplicating a reward or overwriting another device.
let attempts=0
const roundClient={...client,async write(...args){
 const revision=await client.write(...args)
 if(!attempts++)throw Error('lost acknowledgement')
 return revision
}}
let round=new AccountSave(roundClient,{uid:'round'})
const send=number=>{
 const s=initial()
 s.gold=number*8;s.run.cleared=s.run.best=number
 round.stagePayload(JSON.stringify(s))
 return round.flush()
}
await assert.rejects(send(1),/lost acknowledgement/)
assert(round.waiting)
assert.equal(localStorage.getItem(round.key+':sending').length,66)
round=new AccountSave(roundClient,{uid:'round'})
await Promise.all([send(2),send(3),send(4)])
assert.equal(round.revision,2)
assert.equal(attempts,2)
assert.equal(JSON.parse((await round.read()).payload).run.best,4)
assert(!round.conflict&&!round.waiting&&!round.pending)
assert.equal(localStorage.getItem(round.key+':sending'),null)
await Promise.all([round.flush(),send(5)])
assert.equal(JSON.parse((await round.read()).payload).gold,40)
assert.equal(round.revision,3)
// A different device on the same base is still a genuine conflict.
const otherDevice=new AccountSave(client,{uid:'distant'})
offline=true
otherDevice.stage({...initial(),gold:100},0)
await assert.rejects(otherDevice.flush(),/offline/)
offline=false
await client.write('distant',0,JSON.stringify({...initial(),gold:120}))
const restarted=new AccountSave(client,{uid:'distant'})
restarted.stage({...initial(),gold:140},0)
await assert.rejects(restarted.flush(),SaveConflict)
assert.equal(JSON.parse((await restarted.read()).payload).gold,120)
assert.equal(JSON.parse(restarted.pending.payload).gold,140)
console.log('Interrupted round acknowledgement, queued clears and immediate restaging passed')
{
 const uid='outside',id=await mod.exports.rankId(uid)
 const row=(id,stage)=>({id,exists:()=>true,data:()=>({stage,power:1040,runs:3,wins:1,pilot:0})})
 let watch,queries=0,reads=0,count=0,place=121,closed=0
 const docs=Array.from({length:100},(_,i)=>row(i.toString(16).padStart(64,'0'),700-i))
 const store=mod.exports.rankStore({},{
  collection:()=>({}),doc:()=>id,where:()=>({}),orderBy:()=>({}),limit:n=>n,query:()=>({}),
  onSnapshot(q,options,next){queries++;watch=next;return ()=>{closed++}},
  async getDocFromServer(){reads++;return row(id,201-place)},
  async getCountFromServer(){count++;return {data:()=>({count:place-1})}}
 })
 const received=[]
 const feed=store.watch(uid,'stage',v=>received.push([v.self.place,v.self.stage]),()=>assert.fail('rank query failed'))
 const step=()=>new Promise(resolve=>setTimeout(resolve,4))
 watch({docs,metadata:{fromCache:true}})
 watch({docs,metadata:{hasPendingWrites:true}})
 await step()
 assert.equal(received.length,0)
 watch({docs,metadata:{}})
 await step()
 place=118;feed.refreshOwn()
 await step()
 assert.deepEqual(received,[[121,80],[118,83]])
 assert.deepEqual([queries,reads,count],[1,2,2])
 feed.refreshOwn();feed.close()
 await step()
 assert.deepEqual([received.length,closed],[2,1])
 console.log('Positions 121 to 118, one TOP 100 subscription, cached and late snapshots ignored')
}
console.log('Four draw pools: old profile, offline journal, multiple clients, single grant and account isolation passed')
console.log('Cloud save: queued changes, retry, multi-device conflict, account isolation and guest backup passed')

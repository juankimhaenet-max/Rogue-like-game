import assert from 'node:assert/strict'
import {createRequire} from 'node:module'

const require = createRequire(import.meta.url)
const {build} = createRequire(require.resolve('vite'))('esbuild')
const compiled = await build({stdin:{contents:"export * from './src/cloud';export {initial} from './src/meta'",resolveDir:process.cwd()},bundle:true,write:false,format:'cjs'})
const mod = {exports:{}}
new Function('module', compiled.outputFiles[0].text)(mod)
const {AccountSave, SaveConflict, initial} = mod.exports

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
console.log('Cloud save: queued changes, retry, multi-device conflict, account isolation and guest backup passed')

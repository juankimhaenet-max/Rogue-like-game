// Local test profiles only. Inventory, idle, goals and payout boundary checks.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'

import {readFileSync} from 'node:fs'
const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
const code=await build({stdin:{contents:['game','meta','domain/encounter','application/expedition','domain/training','domain/campaign','domain/goals','domain/autoEquip','domain/progression','application/sortie','application/betaShop','domain/gearCatalog','infrastructure/profileCodec'].map(f=>"export * from './src/"+f+"'").join(';'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
let seed=1
Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
new Function('module','require',code.outputFiles[0].text)(mod,()=>({}))
const m=mod.exports

const emit=(test,data)=>console.log(JSON.stringify({test,...data}))
const read=name=>JSON.parse(readFileSync(new URL('./src/data/'+name+'.json',import.meta.url),'utf8'))

// Remove a spawned enemy immediately to deliberately overestimate kills.
for(const [stage,file] of ['waves','trench'].entries()){
 const g=new m.Game([],()=>{},0,stage),waves=read(file)
 let count=0
 for(let frame=1;frame<=g.timeLimit*60;frame++){
  g.t=frame/60;g.wave();count+=g.enemies.length;g.enemies=[]
 }
 const upper=20+read('events').length+waves.slice(0,-1).reduce((sum,w,i)=>
  sum+Math.floor(w.count*w.burst)+w.rate*(waves[i+1].minute-w.minute)*10,0)
 const s=m.initial()
 m.recordBattle(s,count,g.timeLimit)
 const goal=m.goals(s).find(v=>v.id===1)
 emit('spawn budget',{file,count,upper,target:goal.target,ready:goal.ready})
}

for(const treatment of ['noGear','auto','upgrade','upgrade+train']){
 const results=[]
 for(let i=0;i<40;i++){
  seed=42+i
  const s=m.initial()
  let first=0,loss=0,failed=false
  for(let f=1;f<=6000;f++){
   m.advance(s,.1)
   if(s.run.stuck&&!failed){loss++;first||=f/10}
   failed=s.run.stuck
   if(f%100||treatment==='noGear')continue
   m.autoEquip(s,0)
   if(treatment.startsWith('upgrade'))for(const g of m.wornPieces(s))if(g&&g.lv<5)m.upgrade(s,g,g.lv+1)
   if(treatment.includes('train')){
    const q=m.quote(s.up[0],1,0)
    if(q.n&&m.pay(s,q.price))s.up[0]++
   }
   m.refreshEquipment(s)
  }
  results.push({cleared:s.run.best,first,loss})
 }
 const range=key=>{
  const a=results.map(r=>r[key]).sort((x,y)=>x-y)
  return [a[0],(a[19]+a[20])/2,a[39]]
 }
 emit('10 minute idle',{treatment,cleared:range('cleared'),first:range('first'),loss:range('loss')})
}

// Isolate the reward clock from the final kill payout and random extra items.
for(const [t,won] of [[301,true],[419,true],[420,false]]){
 const s=m.initial(),g=new m.Game(s.up,()=>{},0,0,s)
 Object.assign(g,{sortieId:'1-sample',t,won,elite:5,bossKills:5,kills:2300})
 seed=455
 const {gains}=m.settleSortie(s,g)
 const {xp,items,blue,red}=gains
 emit('clock',{t,won,xp,items,blue,red,best:s.best})
 assert.equal(m.settleSortie(s,g),undefined)
}
{
 const s=m.initial(),now=Date.UTC(2026,11,30)
 s.run.last=now-3600000;seed=42
 const message=m.resume(s,now)
 emit('away',{message,cleared:s.run.cleared,blue:s.alloy,red:s.core})
 const milestones=m.goals(s).filter(t=>t.group===2)
 emit('goals',{count:milestones.length,last:milestones.at(-1).target,pass:m.passSteps.at(-1).target})
}
{
 const s=m.initial()
 for(const id of ['starter','supplies','pass']){
  assert(m.redeem(s,id));assert(!m.redeem(s,id))
 }
 emit('free beta orders',{gold:s.gold,blue:s.alloy,red:s.core})
}

// Model only the settlement stream, without manual fusion or salvage.

{
 const s=m.initial()
 Object.assign(s.run,{best:599,difficulty:1,cleared:299,peak:10600})
 s.seconds=4500;s.autoFuse=true
 let count=0,fused=0
 seed=7600
 for(let n=1;n<=1600;n++){
  const r=m.settleRewards(s,360,5,5,(n-1)%3>0,0,2100)
  count+=r.items;fused+=r.fused
  if(n%100!==0&&s.bag.length<46000)continue
  const bytes=Buffer.byteLength(m.encode(s))
  if(n===1133||n===1600){
   const loaded=m.migrate(m.encode(s))
   assert.deepEqual(loaded.bag,s.bag)
   assert.deepEqual(loaded.load,s.load)
   assert(bytes<850000)
  }
  if(n%500===0||n===100||n===1133||n===1600||bytes>850000)emit('bag',{n,count,bag:s.bag.length,fused,bytes})
  if(bytes>850000)break
 }
}

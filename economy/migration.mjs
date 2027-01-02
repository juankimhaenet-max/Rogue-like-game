// Exercise byte-for-byte old encodings in memory. Never read or overwrite a real save.
import {before,baseline,bundle,engine} from './engine.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const now=engine(await bundle()),old=engine(await baseline()),rows=[]
const out=resolve(process.argv[2]||'../tmp/nr-growth')
mkdirSync(out,{recursive:true})
const cases=[
 // stage, lobby levels, worn tier, tuned per slot, wallet, extra stash
 [0,0,0,0,0,0],[5,45,0,3,555,12],[30,235,1,8,7800,36],
 [149,740,3,12,35000,219],[150,1100,3,20,74826,0],[240,1800,4,21,123450,130],
 [300,2400,5,25,250000,250],[599,2950,6,35,560000,500],
 [900,3000,7,40,1400000,760],[1499,3000,8,44,5000000,1400],[1500,3000,8,45,42178561,300]
]
for(const [best,level,rank,lv,gold,stash] of cases){
 const s=old.initial()
 s.run.best=best;s.run.difficulty=Math.min(4,Math.floor(best/300))
 s.run.cleared=best-300*s.run.difficulty
 s.run.xp=best*2457;s.run.seconds=best*43.5;s.run.last=old.clock()
 s.run.cycles=best>=300?1:0;s.run.peak=best*471
 s.up.fill(level);s.armory.parts=best*2
 s.characters=old.crewGates.filter(row=>row.required<=best).map(row=>row.name)
 s.run.pilot=s.characters.length-1
 const r=s.run.pilot
 s.crew[r].lv=Math.min(20,1+Math.floor(best/8));s.armory.levels[r]=Math.min(30,Math.floor(best/5))
 if(best){
  s.gold=s.alloy=10000000
  s.smith.scrolls.fill(10000)
  for(const id of old.regular[0]){
   const g=old.give(s,id,rank),slot=old.gear[id].slot
   s.load[slot]=g.uid
   for(let i=1;i<=lv;i++)assert(old.upgrade(s,g,i))
  }
  for(let i=0;i<stash;i++){const g=old.give(s,i%48,i%(rank+1));g.lock=i%20===0}
  s.best=360;s.runs=12;s.wins=4;s.seconds=3600
  s.known=[12,27,18];s.relicTickets=3
  s.vault.forEach((relic,i)=>relic.copies=Math.min(55,Math.floor(best/(i+3))))
  old.claimGoals(s,'all')
  assert(old.redeem(s,'pass'))
  old.redeem(s,'collect')
 }
 s.gold=gold;s.alloy=Math.floor(gold*.07);s.core=best+32
 const raw=old.encode(s),a=old.migrate(raw),b=now.migrate(raw)
 for(const key of Object.keys(a)){
  if(key==='up'||key==='run')continue
  if(key==='draws'){
   assert.deepEqual(b.draws,{...a.draws,shared:Array(16).fill(0),unread:{skill:[],shared:[]},history:{...a.draws.history,shared:[]}},'legacy draws '+best)
   continue
  }
  assert.deepEqual(b[key],a[key],'pre-economy '+best+' '+key)
 }
 for(const key of Object.keys(a.run))assert.deepEqual(b.run[key],a.run[key],best+' run.'+key)
 assert.deepEqual(b.up.slice(0,a.up.length),a.up)
 assert(!b.up.slice(a.up.length).some(Boolean))
 assert.equal(b.growth.schema,1);assert.equal(b.run.rush,0)
 assert.deepEqual(now.migrate(now.encode(b)),b)
 if(lv){
  // A reset returns what was historically debited, not today's higher fee.
  const reset=now.migrate(raw),paid={...reset.smith.paid[0]}
  assert(now.upgrade(reset,reset.bag[0],0))
  assert.equal(reset.gold,a.gold+paid.gold)
  assert.equal(reset.alloy,a.alloy+paid.alloy)
  assert.equal(reset.smith.scrolls[0],a.smith.scrolls[0]+paid.scrolls)
  assert(!now.upgrade(reset,reset.bag[0],0))
 }
 const per=min=>Math.round(min*1000)/1000
 const attack=level<3000?old.quote(level,1,0).price:null
 if(attack)assert.equal(now.quote(level,1,0).price,attack)
 const next=lv===45?null:lv+1
 const beforeFee=next?old.price(next).gold-old.price(lv).gold:null,afterFee=next?now.price(next).gold-now.price(lv).gold:null
 const oldGold=old.migrate(raw);old.accrue(oldGold,3600)
 const newGold=now.migrate(raw);now.accrue(newGold,3600)
 const protectedFee=next&&lv?now.upgradeCost(b.bag[0],next,b).gold:afterFee
 assert.equal(protectedFee,beforeFee)
 if(lv>=20){
  const r=now.migrate(raw)
  r.bag[0].rank=8;r.gold=10000000;r.alloy=1000000;r.smith.scrolls[0]=50000
  const total=r.gold+r.smith.paid[0].gold
  for(let n=lv+1;n<=45;n++){
   const value=now.upgradeCost(r.bag[0],n,r)
   const schedule=n<=lv+5?old:now
   assert.equal(value.gold,schedule.price(n).gold-schedule.price(n-1).gold)
   assert(now.upgrade(r,r.bag[0],n))
  }
  assert(now.upgrade(r,r.bag[0],0));assert.equal(r.gold,total)
  assert.equal(now.migrate(now.encode(r)).growth.previousPrices[0],Math.min(45,lv+5))
 }
 rows.push({best,level,rank,lv,protectedFee,items:b.bag.length,packed:!!JSON.parse(raw).packed,gold,attack,afterAttack:now.quote(level,1,0).price,
  beforeFee,afterFee,beforePaid:a.smith.paid[0].gold,afterPaid:b.smith.paid[0].gold,
  beforeHourly:per(oldGold.gold-a.gold),afterHourly:per(newGold.gold-b.gold),oldP:old.status(a).power,newP:now.status(b).power})
}
assert(rows.some(v=>v.packed))
for(const patch of [{version:8},{gold:-1},{alloy:1.1},{core:1e25},{run:{last:-4}},{growth:{schema:2}},
 {run:{seconds:-1}},{run:{xp:-2}},{bag:[{uid:1,id:0,rank:0,lv:0},{uid:1,id:0,rank:0,lv:0}]}]){
 assert.throws(()=>now.migrate(JSON.stringify({...old.initial(),...patch})))
}
writeFileSync(out+'/migration.json',JSON.stringify({before,rows},null,2))
console.log('Migration verified',rows.length,'saves,',rows.filter(v=>v.packed).length,'packed, 9 invalid inputs rejected.')

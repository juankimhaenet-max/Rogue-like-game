import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
const files=['meta','game','domain/arsenal','domain/ranks','domain/encounter','domain/sharedSkills','domain/sharedCombat','domain/summons','domain/discovery','domain/evolutionGoals','application/summon','application/sortie','application/expedition','infrastructure/profileCodec']
const result=await build({stdin:{contents:files.map(p=>"export * from './src/"+p+"'").join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
new Function('module','require',result.outputFiles[0].text)(mod,()=>({}))
const m=mod.exports
const fresh=()=>({...m.initial(),core:60000})
const reload=s=>m.migrate(m.encode(s))
const {commonCard,commonSkills:catalog,drawConfig:{shared:cfg}}=m
const roll=(s,r,n=1,commit=()=>true)=>m.summon(s,'shared',n,commit,typeof r==='number'?()=>r:r,1800000000000)
const game=(s,h=0)=>new m.Game(s.up,()=>{},h,0,s)
const mob=(g,x=71,id=0)=>{
 const e=new m.Bot(id,0)
 Object.assign(e,{hp:1e7,max:1e7,x:g.x+x,y:g.y,readyAt:0})
 g.enemies.push(e)
 return e
}
assert.equal(catalog.length,16)
assert.equal(m.commonStart,49)
assert.equal(m.sharedFusions.length,48)
assert.equal(new Set(m.recipeKeys).size,m.allCombos.length)
assert.equal(new Set(m.sharedFusions.map(r=>r.name)).size,48)
for(const key of ['stat','name','evolution'])assert.equal(new Set(catalog.map(d=>d[key])).size,catalog.length)
const all=fresh()
assert.deepEqual(m.skillRanks,['C','R','SR','SSR','L'])
assert.deepEqual(m.gearRanks.slice(0,5),m.skillRanks)
assert.deepEqual(m.commonGrades,m.skillRanks.slice(1))
assert.deepEqual(m.gearRanks.slice(5),['★','★★','★★★','★★★★'])
assert.deepEqual(m.skillRanks.map((_,rank)=>m.fieldSkills.filter(d=>d.rarity===rank).length),[12,20,21,8,4])
const tierOdds=s=>m.commonGrades.map(t=>m.commonPool(s).byGrade(t))
assert.deepEqual(tierOdds(all),[48,36,12,4])
const prices={R:12,SR:9,SSR:3,L:1}
let lower=0
for(const [i,d] of catalog.entries()){
 const s=fresh(),chance=prices[d.tier],id=commonCard(i)
 assert.equal(d.tier,m.gearRanks[d.rarity])
 assert.equal(m.fieldSkills[id].rarity,d.rarity)
 assert.equal(m.commonPool(s).percent(i),chance)
 s.seconds=1e7
 assert(!m.discovered(s,id))
 assert.equal(m.unlockTime(s,id),Infinity)
 assert(!new m.Build(s,0,3).take(id,true))
 assert.equal(m.pickCommon(s,(lower+chance)/100-1e-8),i)
 assert.equal(roll(s,lower/100).items[0].id,i)
 assert.equal(m.commonPool(s).percent(i),0)
 assert.deepEqual(s.unseen,[id])
 assert.deepEqual(reload(s).draws.unread,{shared:[i],skill:[]})
 assert(m.reviewSkills(s,'shared',i,()=>true))
 assert.deepEqual(s.unseen,[id])
 assert.equal(s.draws.shared[i],1)
 assert.equal(s.core,60000-cfg.price)
 assert.deepEqual(reload(s).draws,s.draws)
 assert(m.discovered(s,id))
 assert.equal(m.commonPool(s).total,100-chance)
 const fight=game(s)
 assert.equal(fight.circuit.rank[id],0)
 assert(!fight.circuit.evo.size)
 const offered=[...fight.circuit.offers(),...fight.circuit.offers()]
 assert(offered.includes(m.skillOffset+id),d.name)
 lower+=chance
}
assert.equal(lower,100)
const old=reload({...fresh(),draws:undefined})
assert.deepEqual(old.draws.shared,Array(16).fill(0))
old.draws.shared=[0,1,0,0,1,0]
assert.deepEqual(reload(old).draws.shared,[...old.draws.shared,...Array(10).fill(0)])
for(const bad of [[1],Array(16).fill(-1),Array(16).fill('1'),Array(16).fill(2)]){
 old.draws.shared=bad
 assert.throws(()=>reload(old),/공용 스킬/)
}
const fake=reload({...fresh(),seconds:1e5,known:[49,64],unseen:[49,64]})
assert(!m.discovered(fake,49)&&!m.discovered(fake,64))
assert.deepEqual(fake.unseen,[])
for(const bad of [-.01,1,1.1,NaN,Infinity,null])assert.equal(m.pickCommon(fake,bad),-1)
{
 const s=fresh(),before=m.encode(s)
 let calls=0
 assert(!roll(s,()=>++calls===3?NaN:0,3))
 assert.equal(m.encode(s),before)
 assert(!roll(s,.79,3,()=>false))
 assert.equal(m.encode(s),before)
 assert.throws(()=>roll(s,.79,3,()=>{throw Error('offline')}),/offline/)
 assert.equal(m.encode(s),before)
}
// A card impression never consumes its draft priority, and an old save is quiet.
{
 const s=fresh()
 roll(s,0,3)
 assert.deepEqual(s.draws.unread.shared,[0,1,2])
 const before=m.encode(s)
 assert(!m.reviewSkills(s,'shared',1,()=>false))
 assert.throws(()=>m.reviewSkills(s,'shared','all',()=>{throw Error('offline')}),/offline/)
 assert.equal(m.encode(s),before)
 assert(m.reviewSkills(s,'shared',1,()=>true))
 assert.deepEqual(reload(s).draws.unread.shared,[0,2])
 assert(!m.reviewSkills(s,'shared',1,()=>{throw Error('redundant write')}))
 s.draws.unread={skill:[1],shared:[2,2,0,3,-1,'0',null,1.5,199]}
 assert.deepEqual(reload(s).draws.unread,{skill:[],shared:[2,0]})
 delete s.draws.unread
 assert.deepEqual(reload(s).draws.unread,{skill:[],shared:[]})
 assert.deepEqual(reload(s).unseen,s.unseen)
}
// A completed run clears only the card actually learned, not the skipped option.
{
 const s=fresh()
 roll(s,0,3)
 const g=game(s)
 g.circuit.presented.add(commonCard(0))
 g.circuit.presented.add(commonCard(1))
 g.circuit.take(commonCard(1))
 g.t=10
 assert(m.settleSortie(s,g))
 assert.deepEqual(reload(s).draws.unread.shared,[0,2])
 assert.deepEqual(reload(s).unseen,[commonCard(2)])
}
const total=m.rating(all),bases=[0,1,2].map(h=>new m.Build(all,h).v)
const seen=[],orig=structuredClone(all.draws.levels)
for(const n of [3,3,3,3,1,1,2]){
 const available=m.remainingCommon(all),size=m.rollSize(all,'shared')
 assert.equal(size,Math.min(available,3))
 assert(!roll(all,.3,size+1))
 const r=roll(all,.8,n)
 assert.equal(r.paid,n*cfg.price)
 for(const p of r.items){
  assert(!seen.includes(p.id));seen.push(p.id)
  assert.equal(p.refund,0)
 }
 assert.deepEqual(reload(all).draws,all.draws)
}
assert.equal(all.core,60000-16*cfg.price)
assert.deepEqual(all.draws.levels,orig)
assert.equal(seen.length,catalog.length)
assert.equal(m.rating(all),total)
assert.deepEqual(tierOdds(all),[0,0,0,0])
assert.equal(m.rollSize(all,'shared'),0)
assert.equal(m.pickCommon(all,.3),-1)
assert(!m.canProgress(all,'shared'))
assert(!roll(all,.5))
all.seconds=36000
for(let h=0;h<3;h++){
 const lobby=new m.Build(all,h)
 assert.deepEqual(lobby.v,bases[h])
 for(let k=0;k<16;k++){
  const id=commonCard(k)
  assert(!lobby.allowed(id))
  assert(!lobby.take(id,true))
  const g=game(all,h),b=g.circuit,e=mob(g),hidden=mob(g,67)
  hidden.readyAt=Infinity
  assert(b.take(id))
  b.update(1/60,e)
  const parts=g.links.pulses.filter(p=>p.shape===catalog[k].stat)
  assert(parts.length,catalog[k].name)
  assert.equal(parts[0].cast.branch,-1)
  assert.equal(parts[0].cast.damage,catalog[k].fieldPower)
  b.update(1/60,e)
  assert.equal(g.links.pulses.filter(p=>p.shape===catalog[k].stat).length,parts.length)
  for(let tick=0;tick<70;tick++){g.t+=1/60;g.links.advance(g)}
  assert(e.hp<e.max,catalog[k].name+' hit')
  assert.equal(hidden.hp,hidden.max)
  assert.equal(g.links.pulses.length,0)
  assert(m.commonInterval(k,3)<m.commonInterval(k,2)&&m.commonInterval(k,2)<m.commonInterval(k,1))
  assert(m.commonStrength(k,3)>m.commonStrength(k,2)&&m.commonStrength(k,2)>m.commonStrength(k,1))
  const chain=game(all,h),foe=mob(chain),forms=chain.circuit
  const routes=[0,1,2].map(branch=>m.commonRecipe(k,branch))
  for(const r of routes)assert(m.canPin(all,r,h)&&forms.take(m.allCombos[r].b))
  assert(forms.take(id)&&forms.take(id))
  assert.deepEqual([...forms.evo].filter(i=>routes.includes(i)),[routes[0]])
  assert(forms.take(id)&&!forms.take(id))
  assert(routes.every(i=>forms.evo.has(i)))
  const casts=new m.FieldSupport(),cd=m.commonInterval(k,3,3)
  for(const [i,branch] of [0,1,2,0].entries()){
   chain.t=i*(cd+.001)
   chain.links.pulses.length=0
   casts.update(chain,foe)
   const host=chain.links.pulses.filter(p=>p.shape===catalog[k].stat)
   assert(host.length)
   assert(host.every(p=>p.cast.branch===branch&&p.cast.combo===routes[branch]))
  }
 }
}
// A low-health draft may bring survival forward, but keeps all other choices.
{
 const g=game(reload(all))
 g.circuit.offers()
 g.hp=g.max*.4
 const tray=g.circuit.offers().map(i=>i-m.skillOffset)
 assert.equal(tray.length,3)
 assert.equal(new Set(tray).size,3)
 assert.equal(tray[0],g.circuit.survival)
 assert.equal(m.skillFamily(tray[0]),3)
 g.hp=g.max
 g.circuit.offers()
 assert.equal(g.circuit.survival,-1)
}
const weekly=game(all);weekly.weekly={}
const practice=game(all);practice.practice=true
for(const g of [weekly,practice])for(const [i] of catalog.entries()){
 assert(!g.circuit.allowed(commonCard(i)))
 assert(!g.circuit.take(commonCard(i)))
}
const plan=reload(all)
assert(m.pin(plan,m.commonRecipe(8,2)))
assert.equal(m.pinned(reload(plan)),m.commonRecipe(8,2))
assert.equal(m.pinned(reload(plan),1),-1)
let r=0x17bb,seenAgain=0,maxed=0,totalDrafts=0
const random=Math.random
Math.random=()=>((r=(Math.imul(1664525,r)+1013904223)>>>0)/4294967296)
try{
 for(let n=0;n<480;n++){
  const id=commonCard(n%catalog.length)
  const b=new m.Build({...all,unseen:[id]},n%3,3)
  const first=b.offers()
  assert(first.includes(m.skillOffset+id)&&b.take(id))
  const picked=b.offers().map(x=>x-m.skillOffset)
  assert.equal(new Set(picked).size,3)
  assert(picked.some(i=>!b.rank[i]))
  if(picked.includes(id)){
   seenAgain++
   b.take(id)
   if(b.offers().includes(id+m.skillOffset))maxed++
  }
  const reroll=b.offers(),next=b.offers()
  assert(!reroll.some(i=>next.includes(i)))
  totalDrafts++
 }
}finally{Math.random=random}
assert(seenAgain>totalDrafts*.72&&maxed>seenAgain*.81)
console.log('PASS · 16 draw-only unlocks, weighted sampling, rollback, manual-only hits and all 48 paths on three pilots, slot protection and no reroll repeats')

import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
const code=await build({stdin:{contents:['game','meta','domain/encounter','application/expedition','application/sortie','domain/traits','domain/training','infrastructure/profileCodec'].map(f=>"export * from './src/"+f+"'").join(';'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
let seed=57
Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const mod={exports:{}},render={}
new Function('module','require',code.outputFiles[0].text)(mod,()=>render)
const m=mod.exports, play=s=>new m.Game(s.up,()=>{},s.run.pilot,0,s)
for(let hero=0;hero<3;hero++){
 const s=m.initial()
 s.characters=m.heroes.map(d=>d.name)
 s.run.pilot=hero
 s.run.weapon=(hero+1)%3
 s.run.primary=[1,2,0]
 assert.equal(m.weaponOf(s),hero,'cross-character signature')
 const restored=m.migrate(JSON.stringify(s))
 assert(!('primary' in restored.run||'weapon' in restored.run))
 const g=play(s)
 for(let id=0;id<3;id++)if(id!==hero){
  g.choose(id);g.spawnKit(id,g);g.pickupKits(.02)
  assert.equal(g.levels[id],0)
  assert.equal(g.bursts.length,0)
 }
 for(let i=0;i<6;i++){
  g.t+=44;g.kills+=70;g.dropKit(new m.Bot(0,0));g.pickupKits(.02)
 }
 assert.deepEqual(m.weaponIds(hero).filter(i=>g.levels[i]),[hero])
 assert(g.circuit.allowed(0)&&!g.circuit.allowed(12))
 g.circuit.fieldTime=30
 assert(g.circuit.allowed(12))
 g.circuit.fieldTime=4000
 for(const id of [3,12,13])g.choose(id)
 assert.deepEqual(g.activeSkills,[3,12])
 for(let n=0;n<16;n++){
  g.lv=3+2*n;g.reward()
  const a=g.choices.slice()
  assert.equal(a.length,3)
  const reroll=g.circuit.offers()
  assert(!a.some(i=>reroll.includes(i)),'refresh repeats old choices')
  assert.equal(new Set(a.map(i=>m.skillFamily(i-m.skillOffset))).size,3)
  if(n===0)assert(a.some(id=>m.fieldSkills[id-m.skillOffset].owner===hero))
  assert(a.every(id=>g.circuit.allowed(id-m.skillOffset)))
  g.choose(a[0])
 }
 assert(g.circuit.rank.every((r,i)=>!r||i<40||[-1,hero].includes(m.fieldSkills[i].owner)))
 const cut=play(s)
 cut.relayCount=1;cut.lv=3;cut.reward()
 assert.equal(cut.choices.length,4)
 cut.choose(cut.choices[0]);cut.lv=5;cut.reward()
 assert.equal(cut.choices.length,3)
}
const baseline=m.initial(),lobby=m.initial()
lobby.up.fill(30)
lobby.run.cycles=10;lobby.run.xp=90000
lobby.armory.levels[0]=30;lobby.armory.parts=99
const compare=s=>{
 const g=play(s),target=new m.Bot(9,0)
 target.hp=1e5;target.x=80;g.enemies.push(target)
 g.circuit.hit(target,100,'melee');g.circuit.hurt(29)
 g.gold=100
 return [g.max,g.hp,Math.round(1e5-target.hp),g.circuit.v,g.circuit.rolls,g.circuit.rank,m.settleSortie(s,g).amount]
}
assert.deepEqual(compare(structuredClone(lobby)),compare(structuredClone(baseline)),'lobby boosts leaked into a sortie')
assert(m.encounter(lobby).g.max>m.encounter(baseline).g.max)
assert(m.accrue(lobby,100).gold>m.accrue(baseline,100).gold)
const equipped=m.initial()
equipped.load[0]=m.give(equipped,0,1).uid
const initial=compare(structuredClone(equipped))
equipped.bag[0].lv=5
assert(compare(structuredClone(equipped))[2]>initial[2])
assert.equal(m.trainingMax,12000)
assert.deepEqual(m.trainingOrder.map(i=>m.training[i].name),['공격력','최대 체력','공격 속도','골드 수급','보스 피해','피해 감소'])
for(let k=0;k<6;k++){
 const {price,stepEvery,gain,late}=m.training[k]
 assert(m.bonus(k,3000)>m.bonus(k,2999))
 assert(m.bonus(k,3001)>m.bonus(k,3000))
 assert(Math.abs(m.bonus(k,3000)-(5*gain+late)*1.045)<1e-10)
 let total=0
 for(let lv=0;lv<3000;lv++){
  assert(m.bonus(k,lv+1)>m.bonus(k,lv))
  const step=price+Math.floor(lv/stepEvery)
  assert.equal(m.quote(lv,1,k).price,step)
  total+=step
  assert.equal(m.quote(0,lv+1,k).price,total)
 }
 for(const lv of [0,1,45,49,50,94,997,1950,2951,2997,2999,3000]){
  for(const count of [1,10,50]){
   const q=m.quote(lv,count,k)
   assert.equal(q.n,Math.min(count,m.statCap(k)-lv))
   assert.equal(q.price,Array.from({length:q.n},(_,i)=>m.quote(lv+i,1,k).price).reduce((a,b)=>a+b,0))
  }
 }
}
const zeros=Array(6).fill(0)
for(const [gold,lv] of [[17,1],[850,50],[74000,1000],[582000,3000]]){
 assert.deepEqual(m.recommendedTraining(zeros,gold),{levels:Array(6).fill(lv),price:gold,count:lv*6})
}
for(const up of [zeros,[0,50,2,1,204,3000],[2999,3000,2997,2998,2999,3000],[50,50,50,50,50,50]]){
 for(const gold of [0,1,2,3,4,5,8,9,12,15,16,17,18,25,45,159,499,850,50000,999999999]){
  const original=up.slice(),plan=m.recommendedTraining(up,gold)
  assert.deepEqual(up,original)
  assert.equal(plan.count,plan.levels.reduce((n,v,i)=>n+v-up[i],0))
  assert.equal(plan.price,plan.levels.reduce((n,v,i)=>n+m.quote(up[i],v-up[i],i).price,0))
  assert(plan.price<=gold)
  plan.levels.forEach((lv,i)=>{
   assert(lv>=up[i]&&lv<=m.statCap(i))
   if(lv<m.statCap(i))assert(m.quote(lv,1,i).price>gold-plan.price)
  })
  if(up===zeros){
   const uncapped=plan.levels.filter((l,i)=>l<m.statCap(i))
   assert(Math.max(...uncapped)-Math.min(...uncapped)<=(Math.max(...uncapped)<=3000?1:2))
  }
 }
}
for(const previous of [[1,2,3,4,5,6],[50,99,500,3000,9998,9999]]){
 const old=m.initial();old.version=5;old.up=previous;old.gold=71
 const migrated=m.migrate(m.encode(old))
 const balance=levels=>levels.reduce((sum,lv,i)=>sum+m.quote(0,lv,i).price,0)
 const legacy=[[25,20],[20,16],[45,23],[50,27],[60,30],[35,24]]
 const spent=previous.reduce((sum,lv,i)=>sum+lv*legacy[i][0]+lv*(lv-1)/2*legacy[i][1],0)
 assert.equal(migrated.version,7)
 assert.equal(migrated.gold+balance(migrated.up),71+spent)
 assert(migrated.up.every((v,i)=>v<=3000&&v>=Math.min(3000,previous[i])))
 assert.deepEqual(m.migrate(m.encode(migrated)),migrated)
}
const test=play(m.initial())
test.levels.fill(3)
test.evolutions=new Set([4,5])
const enemy=new m.Bot(10,0)
enemy.x=100;enemy.hp=90000;enemy.guardian={cast:{}}
test.enemies.push(enemy);test.attack(1/60,enemy)
assert(test.zones.length>0&&test.zones.every(z=>z.r<=112))
test.zones=[];test.evolutions.add(3);test.cd[3]=0
test.attack(1/60,enemy)
assert.equal(test.zones.length,0,'the evolved cursor must replace the base zone')
const lens=test.links.pulses.filter(p=>p.weapon===3)
assert(lens.length>0&&lens.some(p=>p.motion==='pull'))
assert(lens.every(p=>p.life<=.8&&p.r<=245),'evolved fields are transient and local')
for(let n=0;n<5;n++){
 test.cd[4]=0;test.attack(1/60,enemy)
 assert(test.zones.filter(z=>z.kind===4).length<=6)
}
const pool=play(m.initial())
const chest={x:20,y:0,chest:10,value:0}
pool.drops=[chest]
for(let n=0;n<349;n++)pool.dropGem({x:400,y:0})
for(let n=0;n<349;n++)pool.dropGem({x:60,y:0})
assert.equal(pool.drops.length,350)
assert(pool.drops.slice(1).every(e=>e.value===10&&e.x===60))
pool.collectGems()
assert.deepEqual(pool.drops,[chest]);assert.equal(pool.xp,3490)
const hidden=play(m.initial())
const target=new m.Bot(3,0)
target.x=330;target.hp=target.max=200;target.venom=10
hidden.enemies=[target]
hidden.circuit.status(target,.1);hidden.circuit.hit(target,100);hidden.circuit.blast(target,50,100,0x112233)
assert.equal(target.hp,200)
target.x=170;hidden.circuit.hit(target,30);assert.equal(target.hp,170)
const layers=[]
Object.assign(render,{Art:{},draw(){},begin(){},end(){},view:{width:640,height:1100},
 surgeField:{paint:()=>layers.push('field'),resonance:()=>layers.push('evolution')},
 signatureField:{paint:()=>layers.push('playerFX'),hero:()=>layers.push('hero')},
 bossField:{focus:p=>p,ground:()=>layers.push('warning'),actor:()=>layers.push('actor'),front(){},indicator(){}}})
test.paint()
assert.deepEqual(layers,['field','playerFX','evolution','warning','actor','hero'])
console.log('PASS · exclusive weapons, varied drafts, mode isolation, gear, prices, placement range, warning visibility')

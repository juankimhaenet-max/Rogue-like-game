import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
const code=await build({stdin:{contents:['game','meta','domain/encounter','application/expedition','application/sortie','domain/traits','domain/training'].map(f=>"export * from './src/"+f+"'").join(';'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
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
lobby.up.fill(30);lobby.vault.forEach(v=>v.lv=5)
lobby.run.cycles=10;lobby.run.xp=90000;lobby.active=[0,21,27]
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
for(let k=0;k<6;k++){
 assert(m.bonus(k,9999)>m.bonus(k,9998))
 const lv=94
 assert.equal(m.quote(lv,10,k).price,Array.from({length:10},(_,i)=>m.quote(lv+i,1,k).price).reduce((a,b)=>a+b,0))
 assert.equal(m.quote(9997,100,k).n,2)
}
const test=play(m.initial())
test.levels.fill(3)
test.evolutions=new Set([3,4,5])
const enemy=new m.Bot(10,0)
enemy.x=100;enemy.hp=90000;enemy.guardian={cast:{}}
test.enemies.push(enemy);test.attack(1/60,enemy)
assert(test.zones.length>0&&test.zones.every(z=>z.r<=112))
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
 signatureField:{paint:()=>layers.push('playerFX'),hero:()=>layers.push('hero')},
 bossField:{ground:()=>layers.push('warning'),actor:()=>layers.push('actor'),front(){},indicator(){}}})
test.paint()
assert.deepEqual(layers,['playerFX','warning','actor','hero'])
console.log('PASS · exclusive weapons, varied drafts, mode isolation, gear, prices, placement range, warning visibility')

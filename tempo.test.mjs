import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url)
const {build}=createRequire(require.resolve('vite'))('esbuild')
const code=await build({stdin:{contents:"export * from './src/meta';export * from './src/game';export * from './src/domain/encounter';export * from './src/run'",resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
let seed=0
Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
new Function('module','require',code.outputFiles[0].text)(mod,()=>({}))
const m=mod.exports
// Time alone cannot open a picker. One merged drop may pay for multiple
// levels. Without an explicit reservation each level presents its own choice.
{
 const g=new m.Game([],()=>{})
 g.wave=()=>{};g.idle=true
 for(let n=0;n<60*70;n++)g.tick(1/60,0,0)
 assert.equal(g.lv,1)
 assert.equal(g.choices.length,0)
 g.xp=g.need-m.GEM_XP
 g.tick(1/60,0,0)
 assert.equal(g.choices.length,0)
 const extra=m.levelCost(2)+m.levelCost(3)+2
 g.drops.push({x:g.x,y:g.y,value:m.GEM_XP+extra,chest:-1})
 g.tick(1/60,0,0)
 const at=g.t
 assert.equal(g.lv,2);assert.equal(g.xp,extra);assert.equal(m.pendingLevels(g.lv,g.xp),2)
 for(let level=2;level<=4;level++){
  assert.equal(g.lv,level)
  assert.equal(g.t,at)
  assert(g.choices.length)
  const before=g.xp,options=g.choices.slice()
  g.tick(1/60,1,0)
  assert.deepEqual(g.choices,options);assert.equal(g.xp,before)
  g.choose(g.choices[0])
  if(level<4)g.tick(1/60,1,0)
 }
 assert.equal(g.xp,2)
 assert.equal(g.choices.length,0)
 g.xp=g.need
 const remote=m.levelCost(5)+17
 g.drops.push({x:2000,y:-2200,value:remote,chest:-1},{x:2000,y:2300,value:0,chest:10})
 g.tick(1/60,0,0)
 assert.equal(g.lv,5);assert.equal(g.xp,remote)
 assert.equal(g.drops.length,1);assert.equal(g.drops[0].chest,10)
 g.choose(g.choices[0]);g.tick(1/60,1,0)
 assert.equal(g.lv,6);assert.equal(g.xp,17);assert.equal(g.t,at)
}
// Two upgrades for the signature and three for each of two active slots.
// All eight weapon turns remain available for every pilot.
for(let h=0;h<3;h++){
 const g=new m.Game([],()=>{},h)
 for(let lv=2;lv<=16;lv++){
  g.xp=g.need
  g.tick(1/60,0,0)
  assert.equal(g.lv,lv)
  const first=g.choices[0]
  assert.equal(first<m.skillOffset,lv%2===0)
  g.choose(first)
 }
 assert.deepEqual(g.activeSkills.map(i=>g.levels[i]),[3,3])
 assert.equal(g.levels[h],3);assert.equal(g.maxedWeapons,3);assert(!g.canTrain)
 for(const lv of [17,18]){
  g.xp=g.need;g.tick(1/60,0,0)
  assert.equal(g.lv,lv);assert(g.choices.every(i=>i>=m.skillOffset))
  g.choose(g.choices[0])
 }
}
// Two actives first. Even id 0 (Keyon) can be booked. Only the next paid
// level fulfils the order, including the XP from a level-15 sweep.
for(let hero=0;hero<3;hero++){
 const g=new m.Game([],()=>{},hero)
 g.wave=()=>{}
 g.lv=13;g.levels[3]=g.levels[12]=3;g.xp=g.need
 const t=g.t
 g.tick(1/60,0,0)
 assert.equal(g.lastUpgrade,hero)
 assert.equal(g.choices.length,3)
 const skill=g.choices[1]
 g.choose(skill)
 assert.equal(g.circuit.rank[skill-m.skillOffset],1)
 assert.equal(g.reservedWeapon,hero)
 assert.equal(g.levels[hero],1)
 const to16=m.levelCost(15),to17=m.levelCost(16)
 g.drops.push({x:4000,y:4000,value:to16+to17-5,chest:-1})
 g.xp=g.need
 g.tick(1/60,0,0)
 assert.equal(g.lv,15);assert.equal(g.levels[hero],2)
 assert.equal(g.choices.length,0);assert.equal(g.reservedWeapon,-1)
 assert.equal(g.xp,to16+to17-5)
 g.tick(1/60,0,0)
 assert.equal(g.t,t);assert.equal(g.lv,16)
 assert.equal(g.lastUpgrade,hero)
 g.choose(g.choices[2])
 g.tick(1/60,0,0)
 assert.equal(g.maxedWeapons,2)
 assert.equal(g.reservedWeapon,hero)
 assert.equal(g.xp,g.need-5)
 g.drops.push({x:g.x,y:g.y,value:5,chest:-1})
 g.tick(1/60,0,0)
 assert.equal(g.lv,17);assert.equal(g.maxedWeapons,3)
 assert.equal(g.xp,0);assert.equal(g.reservedWeapon,-1)
 assert.equal(g.circuit.rank.reduce((sum,n)=>sum+n,0),2)
 assert(!g.evolutions.has(hero),'a reserved level must not grant chest evolution')
 g.xp=g.need;g.tick(1/60,0,0)
 assert.equal(g.lv,18);assert(g.choices.length>=3&&g.choices.every(i=>i>=m.skillOffset))
}
// With reservations off, the same upgrade can be selected at Lv.18.
for(let hero=0;hero<3;hero++){
 const g=new m.Game([],()=>{},hero)
 g.reserveUpgrade=false
 for(let lv=2;lv<=18;lv++){
  g.xp=g.need
  g.tick(1/60,0,0)
  const pick=lv===16?g.choices.find(id=>id>=m.skillOffset):g.choices[0]
  assert.notEqual(pick,undefined)
  if(lv===18)assert(pick<m.skillOffset)
  g.choose(pick)
  if(lv===16||lv===17)assert.equal(g.maxedWeapons,2)
 }
 assert.equal(g.maxedWeapons,3)
}
for(let hero=0;hero<3;hero++)for(let run=0;run<3;run++){
 seed=42+run
 const g=new m.Game([0,0,0,0,0,0],()=>{},hero)
 let spent=0,count=0,singles=0,passives=0
 for(let i=0;i<60*900&&g.hp>0&&!g.won&&!g.timedOut;i++){
  g.tick(1/60,Math.cos(g.t*.6),Math.sin(g.t*.6))
  if(g.choices.length){
   spent+=m.levelCost(g.lv-1)
   count++
   assert.equal(g.lv,count+1)
   const banked=g.drops.reduce((sum,d)=>sum+(d.chest<0?d.value:0),0)
   assert.equal(spent+g.xp+banked,(g.kills-g.elite-g.bossKills-Number(g.won))*m.GEM_XP)
   const options=g.choices
   assert(options.every(id=>id>=m.skillOffset?g.circuit.allowed(id-m.skillOffset):g.lv%2===0&&m.weaponIds(hero).includes(id)&&g.levels[id]<3))
   assert(g.activeSkills.length<=2)
   assert(options.length>=2&&options.length<=4)
   assert.equal(new Set(options).size,options.length)
   if(options.length===1)singles++
   g.choose(options[0])
  }
  if(i===17999)passives=g.levels.slice(6,12).reduce((a,b)=>a+b)
 }
 assert(g.hp<=0||g.won||g.timedOut,'circling must not starve a melee build of kills')
 assert(g.levels.every(n=>n<=3)&&g.circuit.rank.every(n=>n<=3))
 if(hero===2)assert(!g.levels[0])
 console.log(hero,run,Math.round(g.t),g.won,g.lv,count,singles,g.evolutions.size,passives,g.kills)
}
const manual=new m.Game([0,0,0,0,0,0],()=>{})
manual.levels[0]=2;manual.levels[6]=1;manual.reward(10)
assert(!manual.evolved)
manual.choose(0);manual.reward(10)
assert(manual.evolved)
manual.choose(0);assert.equal(manual.levels[0],3)
const s=m.initial()
s.crew[0].lv=20;s.armory.levels[0]=30
assert.equal(m.encounter(s).g.circuit.rank[0],0)
assert.equal(m.encounter(s).auto.kit.length,6)
assert.equal(manual.circuit.rankCap,3)
for(const c of m.combos){
 const b=new m.Game(s.up,()=>{}).circuit
 for(let j=0;j<3;j++)assert(b.take(c.a,true))
 assert(!b.take(c.a,true))
 b.take(c.b,true)
 assert(b.evo.has(m.combos.indexOf(c)))
}

// The low-health safety net fades out over Easy chapter 1. Damage from
// patterns and projectiles must remain identical at high and low health.
{
 function impact(hp,source='contact',cleared=0,difficulty=0){
  const s=m.initial()
  Object.assign(s.run,{cleared,difficulty})
  const g=new m.Game([],()=>{},0,0,s)
  g.circuit.shield=g.inv=0
  g.hp=g.max*hp
  assert(g.hurt(10,source))
  return {loss:g.circuit.lost,inv:g.inv}
 }
 const ratio=n=>impact(.34,'contact',n).loss/impact(.35,'contact',n).loss
 assert(Math.abs(ratio(0)-.44)<1e-6)
 assert(ratio(0)<ratio(15)&&ratio(15)<ratio(30))
 assert.equal(ratio(30),1)
 assert.deepEqual(impact(.34,'contact',0,1),impact(1,'contact',0,1))
 for(const source of ['boss','trace','shot']){
  assert.deepEqual(impact(.34,source),impact(1,source))
  assert(impact(.34,source).inv<impact(.34).inv)
 }
}
const loot=new m.Game(s.up,()=>{})
for(let i=0;i<6;i++){
 loot.spawnKit(i+6,loot)
 loot.pickupKits(1/60)
 assert.equal(loot.pickups.length,0)
 assert.equal(loot.bursts.length,1)
 assert(loot.notice.includes(m.items[i+6].name))
 assert.equal(loot.levels[i+6],1)
 loot.t++
 loot.pickupKits(1/60)
 assert.equal(loot.bursts.length,0)
}

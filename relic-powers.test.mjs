import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
const entries=['game','meta','domain/relics','domain/encounter','domain/gearSpecs','application/interrupted','application/expedition']
const code=await build({stdin:{contents:entries.map(f=>"export * from './src/"+f+"'").join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
new Function('module','require',code.outputFiles[0].text)(mod,()=>({}))
const m=mod.exports
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' expected '+b)
function buildGame(auto,id,copies,hero=0){
 const s=m.initial()
 if(id>=0)s.vault[id].copies=copies
 const g=new m.Game(s.up,()=>{},hero,0,s,auto)
 Object.defineProperty(g,'random',{value:()=>.99})
 const c=g.circuit
 const add=(kind=0,x=10)=>{
  const e=new m.Bot(kind,0)
  e.x=x;e.max=e.hp=1000
  g.enemies.push(e);return e
 }
 const hit=(e,n=10)=>c.hit(e,n,'neutral')
 const hurt=n=>{g.inv=0;c.hurt(n)}
 return {s,g,c,add,hit,hurt}
}
for(const auto of [false,true])for(const [copies,level] of [[1,1],[15,5],[55,10]]){
 const value=id=>m.statGain(id,level),boost=id=>1+m.relicForce(id,level)/100
 const base=buildGame(auto,-1,0)
 near(buildGame(auto,0,copies).g.max,base.g.max+2*level)
 near(buildGame(auto,1,copies).c.attack,base.c.attack+level)
 {
  const {s,g}=buildGame(auto,6,copies)
  g.gold=100
  near(m.incomeRate(s),1+.015*level)
  near(m.snapshot(g).gold,100+Math.floor(1.5*level))
 }
 {
  const {g,c,add}=buildGame(auto,3,copies)
  c.death(add());g.hp=40
  c.death(add());near(g.hp,40+value(3))
  g.t=7.9;c.death(add());near(g.hp,40+value(3))
  g.t=8;c.death(add());near(g.hp,40+value(3)*2)
  g.t=20;g.hp=0;c.death(add());near(g.hp,0)
 }
 {
  const {c,add,hit}=buildGame(auto,5,copies),e=add()
  for(let i=0;i<5;i++)hit(e)
  near(e.hp,1000-50*boost(5));hit(e)
  near(e.hp,1000-(50+10*(1.55+value(5)/100))*boost(5))
  assert.equal(c.relics.latest.id,5)
 }
 {
  const {g,c,hurt}=buildGame(auto,7,copies)
  g.inv=1;c.hurt(20);near(g.hp,100)
  hurt(20);near(g.hp,80+value(7)*.2)
  g.t=8.9;hurt(20);near(g.hp,60+value(7)*.2)
  g.t=9;hurt(20);near(g.hp,40+value(7)*.4)
 }
 {
  const {g,c,hurt}=buildGame(auto,2,copies)
  g.hp=55;hurt(14);near(c.shield,0)
  hurt(1);near(g.hp,41);near(c.shield,value(2)-1)
  c.shield=0;g.t=23.99;hurt(2);near(g.hp,39);near(c.shield,0)
  g.t=24;hurt(1);near(c.shield,value(2)-1)
 }
 {
  const {g,c,add,hit}=buildGame(auto,4,copies),e=add()
  const victims=Array.from({length:7},(_,i)=>add(0,15+i)),far=add(0,130)
  hit(e,100)
  near(e.hp,1000-(100+value(4))*boost(4))
  assert.equal(victims.filter(v=>v.hp<1000).length,4)
  near(victims[0].hp,1000-value(4)*boost(4));near(far.hp,1000)
  g.t=3.99;hit(e,100);near(victims[0].hp,1000-value(4)*boost(4))
  g.t=4;hit(e,100);near(victims[0].hp,1000-value(4)*boost(4)*2)
  assert.equal(c.shots,3)
 }
 {
  const {c,add,hit}=buildGame(auto,8,copies),e=add()
  for(let j=0;j<10;j++)hit(e)
  near(e.hp,1000-(100+value(8)*.2)*boost(8))
  assert.equal(c.shots,10)
 }
 {
  const {g,c,hurt}=buildGame(auto,9,copies)
  hurt(200);near(g.hp,value(9));near(g.inv,2)
  c.hurt(200);near(g.hp,value(9))
  hurt(200);assert(g.hp<=0)
  assert.equal(c.relics.restored,true)
 }
 {
  const {g,c,add,hit}=buildGame(auto,10,copies),e=add()
  near(c.relics.attackPeriod,1);hit(e)
  near(c.relics.attackPeriod,1-value(10)/100)
  g.t=3;hit(e);near(c.relics.attackPeriod,1)
  g.t=12;hit(e);near(c.relics.attackPeriod,1-value(10)/100)
  const slow=base.add()
  base.g.attack(1/60,slow);g.attack(1/60,e)
  near(g.cd[0],base.g.cd[0]*(1-value(10)/100))
 }
 for(const kind of [0,8,9,10]){
  const {add,hit,c}=buildGame(auto,11,copies),e=add(kind)
  e.hp=10*value(11)+5
  hit(e,1);assert(e.hp>0)
  hit(e,6);assert.equal(e.hp===0,kind>=8)
  if(kind>=8)assert.equal(c.relics.latest.id,11)
  assert.equal(c.relics.executions,kind>=8?1:0)
  if(kind>=8){hit(e,6);assert.equal(c.relics.executions,1)}
 }
}
// No hidden kills, no proc-on-proc chains, no extra time from changing gear.
{
 const {g,c,add,hit}=buildGame(false,4,55)
 const enemy=add(0,275),hidden=add(0,304),notReady=add(0,254)
 notReady.readyAt=5
 hit(hidden);hit(notReady);assert.equal(c.shots,0)
 hit(enemy);near(hidden.hp,1000);near(notReady.hp,1000);assert.equal(c.shots,1)
 g.t=10;hit(hidden);near(hidden.hp,1000)
}
{
 const s=m.initial();s.vault[9].copies=1
 const fight=m.encounter(s),c=fight.g.circuit
 c.v.revive=1;c.hurt(9999)
 assert.equal(c.spent,1);assert.equal(c.relics.restored,false)
 fight.g.inv=0;c.hurt(9999);near(fight.g.hp,fight.g.max*.44)
 s.vault[9].copies=55;m.refreshEquipment(s)
 assert.equal(m.encounter(s),fight)
 fight.g.inv=0;c.hurt(9999);assert(fight.g.hp<=0)
 const fresh=new m.Encounter(s);assert(!fresh.g.circuit.relics.restored)
}
// A stage of a higher grade always contributes more to displayed power,
// including when an S bonus is a raw stat such as HP or gold.
for(const copies of m.thresholds){
 let prior=0
 for(const {items} of m.relicBands){
  const gains=items.map(({id})=>{
   const s=m.initial(),start=m.rating(s,0)
   s.vault[id].copies=copies
   return m.rating(s,0)-start
  })
  assert(Math.min(...gains)>prior)
  prior=Math.max(...gains)
 }
}
for(const hero of [0,1,2]){
 const s=m.initial(),score=m.rating(s,hero)
 for(const v of s.vault)v.copies=55
 assert.equal(m.rating(s,hero)-score,4910)
 assert(!m.gearSpecs(s,hero).extra.some(k=>k.startsWith('relic')))
 for(const auto of [true,false]){
  const g=new m.Game(s.up,()=>{},hero,0,s,auto)
  const e=new m.Bot(9,0);e.hp=e.max=1e7;e.x=10;g.enemies.push(e)
  for(let i=0;i<500;i++)g.circuit.hit(e,10,'neutral')
  assert.equal(g.circuit.shots,500)
  assert(g.fx.length<=220&&g.upgradeRings.length<=24)
  assert(Number.isFinite(e.hp)&&e.hp>0&&e.hp<1e7)
 }
}
console.log('PASS · 12 relics at levels 1/5/10, lobby and sortie, three pilots, visibility, trigger timing and refresh')

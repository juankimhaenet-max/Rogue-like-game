import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url)
const {build}=createRequire(require.resolve('vite'))('esbuild')
const code=await build({stdin:{contents:"export * from './src/meta';export * from './src/game';export * from './src/domain/crewAccess'",resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
new Function('module','require',code.outputFiles[0].text)(mod,()=>({}))
const m=mod.exports,s=m.initial()
assert.equal(m.calc(s,0).hp,100)
for(const d of m.gear){
 const a=m.initial(),g=m.give(a,d.id)
 a.load[d.slot]=g.uid
 assert.notDeepEqual(m.calc(a,0),m.calc(s,0))
}
s.gold=s.alloy=1000
s.smith.scrolls[0]=15
const g=m.give(s,0);m.give(s,0)
assert(!m.upgrade(s,g,5));for(let lv=1;lv<=5;lv++)assert(m.upgrade(s,g,lv));g.lock=true;assert.equal(m.planSet(s,0,1).pairs.length,0)
g.lock=false;s.load[0]=g.uid;assert.equal(m.planSet(s,0,1).pairs[0].base,g);s.load[0]=0
assert(!m.consume(s,[g,g,g]));assert(m.consume(s,m.materials(s,g)));assert.equal(s.gold,890);assert.equal(s.alloy,970);assert.equal(s.bag.length,1);assert.equal(s.bag[0],g);assert.equal(g.lv,5);assert(m.upgrade(s,g,0));assert.equal(s.gold,1000);assert.equal(s.alloy,1000)
for(let id=48;id<=57;id++){const a=m.initial(),x=m.give(a,id),y=m.give(a,id);assert(m.consume(a,[x,y]));assert.equal(x.rank,1);assert.equal(x.id,id)}
for(let i=0;i<6;i++){const a=m.initial();for(let j=0;j<6;j++)a.load[j]=m.give(a,i+j*6).uid;assert.equal(m.setsOn(a)[i],6)}
console.log('3-1..3 pass')
assert.deepEqual(m.heroes.map(h=>h.name),['키온','틴트','리프'])
const previous=m.initial()
previous.characters=['라온','세라','노크','하린']
previous.crew.push({lv:15,star:4,frag:21,awake:1})
previous.run.pilot=3
const migrated=m.migrate(JSON.stringify(previous))
assert.equal(migrated.run.pilot,0)
assert.deepEqual(migrated.reserve,['하린'])
assert.equal(migrated.crew[3].frag,undefined);assert(migrated.alloy>=21)
m.loot(migrated,100)
assert.equal(migrated.crew[3].frag,undefined);assert(migrated.alloy>=21)
for(let i=0;i<m.heroes.length;i++){
 const p=m.initial();p.wild=p.gold=p.alloy=p.core=1e5
 if(!p.characters.includes(m.heroes[i].name))m.grantPilot(p,i)
 while(m.train(p,i,'lv')){}
 assert(!m.train(p,i,'star'))
 for(let n=1;n<7;n++)assert.equal(m.grantPilot(p,i).level,n+1)
 assert(m.train(p,i,'awake'));assert(m.train(p,i,'awake'));assert.equal(p.crew[i].star,7)
}
for(const {id,stat,start} of m.relics){
 const p=m.initial(),before=m.calc(p,0)[stat]??0
 p.vault[id].copies=1
 assert.equal(m.calc(p,0)[stat],before+start)
 assert.equal(m.calc(p,0,'sortie')[stat],before+start)
}
for(const [i,c] of m.combos.entries()){
 const b=new m.Build(m.initial(),0)
 for(const k of [c.a,c.b])if(m.skills[k].requires>=0)b.take(m.skills[k].requires)
 for(let rank=0;rank<5;rank++)b.take(c.a);b.take(c.b);assert(b.evo.has(i),c.name)
}
const p=m.initial();m.loot(p,3);p.gold=10000;p.runs=1;p.seconds=120
m.talents.forEach((_,i)=>assert(m.talent(p,i)));m.talent(p,-1);assert.equal(p.gold,10000)
assert.deepEqual(m.migrate(JSON.stringify(p)),p)
console.log('3-4..10 model pass')
for(const d of m.skills){
 const g=new m.Game([0,0,0,0,0,0],()=>{})
 const b=g.circuit;b.fieldTime=4000
 if(d.requires>=0)b.take(d.requires)
 assert(b.take(d.id));assert(b.v[d.stat]>0)
 while(b.take(d.id)){} assert(!b.offers().includes(d.id+m.skillOffset))
}
for(const h of m.heroes){
 const g=new m.Game([0,0,0],()=>{},h.id);g.auto=true
 for(let i=0;i<1800;i++)g.tick(1/60,1,0)
 assert(g.kills>0,h.name)
}
const t=new m.Game([0,0,0],()=>{});t.circuit.fieldTime=4000;t.circuit.take(26);t.hurt(300);assert(t.hp>0);t.inv=0;t.hurt(300);assert(t.hp<=0)
console.log('skill caps, heroes, revive pass')
for(const d of m.gear){
 const p=m.initial(),g=m.give(p,d.id,6);p.load[d.slot]=g.uid;g.lv=35
 const game=new m.Game(p.up,()=>{},0,0,p)
 assert.deepEqual(game.circuit.v,m.calc(p,0,'sortie'))
 game.target=20;game.god=game.auto=true
 for(let i=0;i<300;i++)game.tick(1/60,1,0)
 assert(game.kills&&Number.isFinite(game.hp),d.name)
}
for(const d of m.skills){
 const game=new m.Game([0,0,0],()=>{})
 game.circuit.fieldTime=4000
 if(d.requires>=0)game.choose(d.requires+m.skillOffset)
 game.choose(d.id+m.skillOffset)
 game.target=40;game.auto=true
 for(let i=0;i<360;i++)game.tick(1/60,1,0)
 assert(game.circuit.rank[d.id]&&Number.isFinite(game.hp)&&game.kills,d.name)
}
for(const [i,c] of m.combos.entries()){
 const game=new m.Game([0,0,0],()=>{})
 const b=game.circuit;b.fieldTime=4000
 for(const k of [c.a,c.b])if(m.skills[k].requires>=0)b.take(m.skills[k].requires)
 for(let rank=0;rank<5;rank++)b.take(c.a);b.take(c.b);assert(b.evo.has(i))
 game.target=60;game.auto=true;game.hp=30
 for(let j=0;j<480;j++)game.tick(1/60,1,0)
 assert(game.kills&&game.fx.length<=256&&game.shots.length<100,c.name)
}
console.log('live loadouts pass')
for(let i=0;i<m.relics.length;i++){
 const p=m.initial();p.vault[i].copies=55
 const g=new m.Game(p.up,()=>{},0,0,p,true);g.target=36;g.auto=true;g.god=true
 const key=m.relics[i].stat
 assert(g.circuit.v[key]>0)
 for(let j=0;j<240;j++)g.tick(1/60,1,0)
 assert(g.kills>0&&Number.isFinite(g.max))
}
{
 const p=m.initial(),a=m.give(p,0,4),b=m.give(p,1,4);p.core=0;b.lock=true
 const before=JSON.stringify(p)
 assert(!m.consume(p,[a,b,...p.bag.slice(2)]));assert.equal(JSON.stringify(p),before)
 b.lock=false;p.load[0]=b.uid;assert(!m.consume(p,[a,b,...p.bag.slice(2)]))
 p.load[0]=0;assert(m.consume(p,m.materials(p,a)));assert.equal(p.bag[0].rank,5)
 assert(!m.consume(p,[a,b,...p.bag.slice(2)]))
}
console.log('relic combat and atomic merge pass')
{
 const g=new m.Game([0,0,0],()=>{});g.spawn(0);g.spawn(0)
 const [a,b]=g.enemies;b.x=a.x;b.y=a.y
 g.circuit.evo.add(0);a.direct=true;a.burn=3;g.circuit.death(a)
 assert(b.burn>0&&!b.direct);const quota=g.circuit.quota;g.circuit.death(b);assert.equal(g.circuit.quota,quota)
}
// Check rules against specific observable effects, in addition to the loadout smoke cases.
function encounter(ids=[]){
 const g=new m.Game([0,0,0,0,0,0],()=>{})
 g.circuit.fieldTime=4000
 for(const id of ids)g.choose(m.skillOffset+id)
 g.spawn(0);g.spawn(0)
 for(const x of g.enemies){x.x=50;x.y=0;x.hp=x.max=20000}
 return g
}
{
 const g=encounter([16,17,18,19,20,21,22,23,24,25,28,29,30,31,32,33])
 const [e,f]=g.enemies,b=g.circuit
 g.hp=40;b.update(.5,e);assert(b.count>0&&b.shield>0&&g.hp>40)
 for(let i=0;i<4;i++)b.hit(e,20)
 assert(e.burn&&e.cold&&e.stop&&e.venom&&e.cut&&e.curse)
 assert(f.hp<20000);assert.equal(b.status(e,.1),0)
 const old=e.hp;g.hurt(20);assert(g.inv>.5&&e.hp<old)
}
{
 const g=encounter([0,1,2,3,4,5,7,8,9,10,11,12,13,14,15])
 assert(g.max===115&&g.range>1&&g.circuit.haste>0&&g.circuit.attack>0)
 assert(!g.circuit.allowed(6))
 const e=g.enemies[0];g.attack(.02,e)
 assert(!g.shots.length&&g.signature.casts[0].kind==='smash'&&e.hp<20000)
 g.choose(1);g.attack(.02,e);assert(!g.levels[1]&&!g.shots.length)
 const tint=new m.Game([],()=>{},1);tint.enemies=[e];tint.attack(.02,e);assert(tint.shots.some(p=>p.splash&&p.damage>0))
 const hp=e.hp
 for(let i=0;i<20;i++)g.circuit.hit(e,50)
 assert(hp-e.hp>1000)
}
{
 const g=encounter([27,34,35,38,39])
 g.kills=40;g.cd.fill(2);g.hp=24
 const b=g.circuit;b.death(g.enemies[0])
 assert(g.hp===25&&b.fury&&b.surge&&b.fast>0&&g.cd[0]<2)
}
{
 const g=encounter([16,37,2,36])
 const before=Math.random;Math.random=()=>0
 for(let i=0;i<3;i++)g.circuit.hit(g.enemies[0],10)
 Math.random=before
 assert(g.circuit.quota===2&&g.enemies[0].heat===0)
}
console.log('trigger checks pass')
{
 const g=encounter([39,27]);g.hp=20;g.cd.fill(3)
 for(let i=1;i<=10000;i++){g.kills=i;g.circuit.death(g.enemies[0])}
 assert(g.cd[0]>2.95);assert.equal(g.hp,21)
}
console.log('kill proc limits pass')
{
 const g=new m.Game([0,0,0],()=>{});g.god=true;g.idle=true;g.lv=4;g.xp=g.need
 g.drops=[{x:9999,y:9999,value:123,chest:-1},{x:-9999,y:0,value:77,chest:-1},{x:9999,y:0,value:0,chest:10}]
 g.tick(1/60,0,0)
 assert.equal(g.lv,5);assert.equal(g.xp,200);assert.equal(g.drops.length,1);assert.equal(g.drops[0].chest,10)
 g.choose(g.choices[0]);g.xp=0;g.seek(30);assert.equal(g.t,300);g.tick(1/60,0,0)
 assert.equal(g.boss.id,10)
 g.auto=true
 for(let i=0;i<14500&&!g.timedOut;i++)g.tick(1/60,0,0)
 assert.equal(g.t,540);assert(!g.won)
}
console.log('5-minute waves and 4-minute boss deadline and global XP pickup pass')

{
 const g=new m.Game([0,0,0],()=>{})
 for(let i=0;i<7;i++)g.choose(0)
 assert.equal(g.levels[0],3)
 assert.deepEqual(g.upgradeRings.map(r=>r.rank),[3,5])
 for(let i=0;i<7;i++)g.choose(m.skillOffset+16)
 assert.equal(g.circuit.rank[16],3)
 assert.deepEqual(g.upgradeRings.map(r=>r.rank),[3,5,3,5])
}
console.log('weapon and skill rank caps and effects pass')
{
 const g=new m.Game([0,0,0],()=>{})
 g.idle=g.god=true
 g.drops=Array.from({length:350},()=>({x:9999,y:9999,value:0,chest:10}))
 g.spawn(0);g.enemies[0].hp=0
 g.tick(1/60,0,0)
 const gem=g.drops.find(d=>d.chest<0)
 assert(gem&&gem.value>0)
 g.collectGems()
 assert.equal(g.xp,gem.value)
 assert.equal(g.drops.length,350)
}
console.log('XP preserved when the drop list is full of chests')

{
 const p=m.migrate('{"focusRelic":29}')
 const run=(time,won)=>m.settle(p,time,0,0,won,0,0)
 assert(!run(119,false).includes('목표 보상'))
 assert(run(120,false).includes('보너스 다이아 +1'))
 assert(run(310,true).includes('보너스 다이아 +2'))
 assert(p.alloy>=3)
 assert(!('focusRelic' in p));assert.equal(p.vault.length,12)
}

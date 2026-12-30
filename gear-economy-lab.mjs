// Reproducible gameplay samples. Fixed movement and input are not human win rates.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'

import {player,playStyles} from './mixed-drafts.mjs'
const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
const code=await build({stdin:{contents:['game','meta','domain/encounter','application/expedition','domain/training','domain/arsenal','domain/crewAccess','domain/campaign','domain/goals','domain/autoEquip','domain/progression','application/sortie','application/interrupted','application/claimGoals','infrastructure/profileCodec','domain/sortieBoss','domain/relics','application/betaShop','domain/weekly','domain/gearCatalog','domain/bossSkills'].map(f=>"export * from './src/"+f+"'").join(';'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
let seed=1
Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
new Function('module','require',code.outputFiles[0].text)(mod,()=>({}))
const m=mod.exports

// Static profiles use the corresponding map's recommended slot level. These
// fixtures isolate income from progression and never touch a player's save.
const trials=[
 [0,0,0,0,0],[120,2,5,25000,8],[270,4,10,150000,16],
 [570,5,19,200000,18],[870,6,30,300000,22],[1470,8,45,500000,30]
]
function sample([stage,rank,lv,xp,training],i){
 seed=77801+stage*100+i
 const s=m.initial(),hero=0
 Object.assign(s.run,{best:stage,difficulty:Math.floor(stage/300),cleared:stage%300,xp})
 m.recruit(s)
 if(stage){
  s.seconds=4000;s.crew[0]={lv:Math.min(20,training),star:4,awake:1};s.up.fill(training)
  for(let k=0;k<8;k++){
   s.smith.levels[k]=lv
   const piece=m.give(s,k*6+(stage>300?(k+1)%6:0),rank)
   s.load[k]=piece.uid
  }
 }
 const power=m.rating(s),mark=s.next,style=playStyles[i%playStyles.length]
 const g=new m.Game(s.up,()=>{},hero,0,s)
 const input=player(m,style,seed,'touch')
 g.sortieId='1-'+(seed+1000000).toString(36)
 for(let k=0;k<26000&&g.hp>0&&!g.won&&!g.timedOut;k++){
  if(g.choices.length)g.choose(input.pick(g))
  else g.tick(1/60,...input.stick(g,Math.cos(g.t),Math.sin(g.t)))
 }
 assert(g.hp<=0||g.won||g.timedOut)
 const {gains}=m.settleSortie(s,g)
 const drops=s.bag.filter(g=>g.uid>=mark)
 assert.equal(drops.length,gains.items)
 // Don't count existing gear, locked rewards or the best loadout as fodder.
 m.autoEquip(s,hero)
 const free=drops.filter(g=>m.spare(s,g))
 const bySlot=m.slots.map((_,k)=>free.filter(x=>m.gear[x.id].slot===k).map(x=>x.rank))
 return {stage,i,style,power,seconds:+g.t.toFixed(2),won:g.won,gold:gains.gold,blue:gains.blue,
  items:gains.items,spare:free.length,bySlot}
}

function summarize(samples){
 const midpoint=values=>{
  const a=values.slice().sort((a,b)=>a-b)
  return (a[Math.floor(a.length/2)]+a[Math.floor((a.length-1)/2)])/2
 }
 for(const [stage] of trials){
  const rows=samples.filter(row=>row.stage===stage)
  const med=k=>midpoint(rows.map(r=>r[k]))
  const minutes=rows.reduce((n,r)=>n+r.seconds,0)/60
  const perMinute=read=>+(rows.reduce((n,r)=>n+read(r),0)/minutes).toFixed(2)
  const yieldOf=(row,value)=>row.bySlot.flat().reduce((n,r)=>n+value(r),0)
  console.log(JSON.stringify({stage,samples:rows.length,median:{seconds:med('seconds'),gold:med('gold'),blue:med('blue'),items:med('items'),spare:med('spare')},
   perMinute:{gold:perMinute(r=>r.gold),blue:perMinute(r=>r.blue),
    extraGoldIfSalvaged:perMinute(r=>yieldOf(r,m.salvageGold)),scrollsIfSalvaged:perMinute(r=>yieldOf(r,m.scrollYield))}}))
 }
}
const n=Number(process.env.GEAR_SAMPLES||24),start=Number(process.env.GEAR_OFFSET||0)
const stream=process.argv.includes('--raw'),samples=[]
for(let i=start;i<start+n;i++)for(const row of trials){
 const result=sample(row,i)
 if(stream)console.log(JSON.stringify(result))
 else samples.push(result)
}
if(!stream)summarize(samples)

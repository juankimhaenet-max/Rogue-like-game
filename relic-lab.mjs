// Matched 60 Hz fights using the same seeds, equipment, inputs and stages in every cohort.
import {readFileSync} from 'node:fs'
import {m,play,reseed} from './balance-lab.mjs'
import {sample} from './chapter-lab.mjs'
import {player} from './mixed-drafts.mjs'
const tuning=JSON.parse(readFileSync(new URL('./src/data/sortieBoss.json',import.meta.url)))
const roster=['flex','random','explore','combo','rare','survive']
const reps=Number(process.env.SAMPLES||6)
const mode=process.argv.includes('--auto')?'auto':process.argv.includes('--sortie')?'sortie':'both'
const groups=(process.env.GROUPS||'bare,none,S,SR,SSR,L,ten,sixty,all').split(',')
const cases=(process.env.CASES||'0-1,0-5,0-10,1-5,2-10,3-10,4-10').split(',')
const mean=arr=>arr.length?Math.round(arr.reduce((a,b)=>a+b,0)/arr.length*10)/10:null
function build(d,c,h,i,group,lobby){
 const s=sample(m,d,c,30,i,'both',h,group==='bare'?0:tuning.recommend[d][c])
 if(lobby){
  // Fixed idle investment per stage. No status/peak-derived monster scaling.
  const progress=d*10+c+1
  const levels=[0,4,10,15,21,26,30,37,45,55,66,80,96,110,125,140,165,190,210,230,250,280,310,345,380,420,460,500,540,610,680,750,830,910,990,1060,1130,1210,1300,1400,1480,1600,1720,1850,1970,2120,2290,2440,2600,2790,3000]
  s.up.fill(levels[progress])
  s.run.xp=(Math.min(70,progress*2))**2*100
  s.run.cycles=d*2
  s.armory.levels[h]=Math.min(progress,30)
  if(process.argv.includes('--budget')){
   // Only one-time chapter rewards. Skip passive income, manual play, free packs and gold bonuses.
   const xp=32100*d*(d+1)/2+(3210*c+2210)*(d+1)
   const budget=xp/5*.27
   let lv=0
   while(lv<m.trainingMax&&m.training.reduce((a,_,j)=>a+m.quote(0,lv+1,j).price,0)<=budget)lv++
   s.up.fill(lv);s.run.xp=xp;s.run.cycles=Math.floor(d/2)
   s.armory.levels[h]=Math.min(progress,15)
  }
 }
 const first=['S','SR','SSR','L'].includes(group)
 if(first){
  const ids=m.relics.filter(r=>r.grade===group)
  s.vault[ids[i%3].id].copies=1
 }
 if(['ten','sixty'].includes(group)){
  // Space adjacent trials apart so the first draw is not always the same SR relic.
  // Each 60-pull sample starts with exactly the same ten rewards as its matched 10-pull case.
  let seed=Math.imul(i+986,0x6d2b79f5)>>>0
  for(let j=0;j<(group==='ten'?10:60);j++){
   const k=m.rollRelic(((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296))
   s.vault[k].copies=Math.min(55,s.vault[k].copies+1)
  }
 }
 if(group==='all')for(const v of s.vault)v.copies=55
 if(group==='noGear'){s.load.fill(0);s.bag=[]}
 if(group==='stars')s.crew[h].star=7
 if(group==='skills')s.draws.levels.fill(10)
 return s
}
for(const key of cases){
 const [d,n]=key.split('-').map(Number),c=n-1
 for(const group of groups){
  const run=[],boss=[]
  for(let i=0;i<reps;i++){
   const hero=d?(i+Math.floor(i/6))%3:c<5?0:i%2
   if(mode!=='sortie'){
    reseed(42+i)
    const s=build(d,c,hero,i,group,true),f=m.encounter(s)
    let won=false
    for(let t=0;t<37*60&&!s.run.stuck&&!won;t++)won=f.tick(1/60)
    boss.push({won:!!won,time:f.g.t,hp:Math.max(0,f.g.hp/f.g.max),remaining:won?0:100*(1-s.run.progress)})
   }
   if(mode!=='auto'){
    const input=player(m,roster[i%6],42+i,['touch','casual','orbit'][Math.floor(i/6+i%3)%3])
    run.push(play(hero,0,i,()=>build(d,c,hero,i,group,false),input))
   }
  }
  const data={key,group,reps}
  if(boss.length)data.lobby={wins:boss.filter(r=>r.won).length,seconds:mean(boss.map(r=>r.time)),left:mean(boss.map(r=>r.remaining))}
  if(run.length)data.sortie={wins:run.filter(r=>r.won).length,full:run.filter(r=>r.maxAtBoss===3).length,boss:run.filter(r=>r.reachedBoss).length,seconds:mean(run.filter(r=>r.won).map(r=>r.t-300)),kills:mean(run.map(r=>r.kills)),left:mean(run.map(r=>r.remaining??100))}
  console.log(JSON.stringify(data))
 }
}

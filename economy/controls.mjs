// Paired build trials. Use a copy of a measured account at each chapter end.
// The unlocked roster and matched pilot investment are test controls, not live grants.
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {bundle,engine} from './engine.mjs'
import {sortie} from './play.mjs'
const path=resolve(process.argv[2]||'../tmp/nr-growth/final-v2')
const code=await bundle()
const samples=[1,2,3,4].map(seed=>JSON.parse(readFileSync(path+'/mixed-'+seed+'.json')))
const onlyAuto=process.argv.includes('--auto')
const auto=[],manual=onlyAuto?JSON.parse(readFileSync(path+'/controls.json')).manual:[]
for(const [i,stage] of [30,150,300,600,900,1200,1500].entries()){
 for(const sample of samples){
  const m=engine(code,sample.seed+10)
  function profile(hero){
   const s=m.migrate(sample.profiles[i])
   assert.equal(s.run.best,stage)
   m.setTime(s.run.last)
   s.run.pilot=hero;s.characters=m.heroes.map(v=>v.name)
   s.crew[hero]={...s.crew[0]};s.armory.levels[hero]=s.armory.levels[0]
   s.run.cleared--;s.run.best--;s.run.outage=null;s.run.rush=0;s.growth.failures=0;s.growth.scoutSeconds=0
   return s
  }
  for(const hero of [0,1,2]){
   for(const seed of [13,21,31,43])for(const assist of ['base','cuts','learn','both']){
    const s=profile(hero)
    if(assist==='cuts'||assist==='both')assert(m.recordOutage(s.run,m.targetFor(s.run),3,'paired'))
    if(assist==='learn'||assist==='both')s.growth.failures=132
    m.seed(seed)
    const f=new m.Encounter(s)
    let won=false
    for(let k=0;k<60*f.timeLimit+1&&!f.retry;k++)if(f.tick(1/60)){won=true;break}
    auto.push({hero,stage,assist,account:sample.seed,seed,seconds:f.g.t,won,rate:100*(won?1:s.run.progress)/f.g.t})
   }
   if(!onlyAuto&&[300,900,1500].includes(stage)){
    for(const seed of [0,1,2,3,4,5])for(const build of (hero===0?['full','bare','noRelics']:['full'])){
     const s=profile(hero)
     if(build==='bare')s.load.fill(0)
     if(build==='noRelics')s.vault.forEach(r=>r.copies=0)
     m.seed(21000+sample.seed*101+seed)
     const result=sortie(m,s,seed,seed%2?'touch':'casual')
     manual.push({hero,account:sample.seed,seed,build,...result})
     assert.equal(result.stage,stage)
    }
   }
  }
 }
 console.log('Paired checkpoint',stage,auto.length,manual.length)
 writeFileSync(path+'/controls.json',JSON.stringify({auto,manual}))
}

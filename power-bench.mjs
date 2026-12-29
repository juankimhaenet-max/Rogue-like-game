// Exercise the live rendering path with the existing 500-enemy bench loadout.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const skills=JSON.parse(readFileSync('src/data/bossSkills.json','utf8'))
const chapter=Number(process.env.BOSS??0)-1
assert(Number.isInteger(chapter)&&chapter>=-1&&chapter<skills.length)
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']})
try{
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 const url=new URL(process.env.URL||pathToFileURL('Afterglow.html').href)
 url.searchParams.set('bench','')
 await p.goto(url.href)
 await p.waitForFunction(()=>window.benchmark)
 const stats=await p.evaluate(async chapter=>{
  const g=window.benchmark(500,false)
  g.seek(4.5);g.target=500
  for(const i of [16,16,15,17,17,18,29,29,32,22,22,24,19,19,12,33,33,14,2,2,9,1,1,8])g.circuit.take(i)
  if(chapter<0){
   // The stock benchmark skips timed objectives. Enable only their simulation here.
   const update=g.updateRelay.bind(g)
   g.updateRelay=dt=>{g.target=0;update(dt);g.target=500}
  }else{
   // Test rage effects while the other 499 slots replenish normally.
   g.mission.chapter=chapter
   g.spawn(10)
   Object.assign(g.boss,{x:g.x+230,y:g.y,hp:1e8,max:3e8})
  }
  const gl=document.querySelector('main>canvas').getContext('webgl2')
  const ext=gl?.getExtension('WEBGL_debug_renderer_info')
  const renderer=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown'
  const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
  const warmup=performance.now()
  while(performance.now()<warmup+2000)await frame()
  let start=performance.now(),last=start,min=Infinity,max=0,active=0
  const deltas=[],seen=new Set()
  do{
   await frame()
   const now=performance.now()
   deltas.push(now-last);last=now
   const cast=g.boss?.guardian?.cast
   if(cast)seen.add(cast.skill.id)
   if(g.relay||cast)active++
   min=Math.min(min,g.enemies.length);max=Math.max(max,g.enemies.length)
  }while(last-start<14000)
  deltas.sort((a,b)=>a-b)
  return {renderer,min,max,active,skills:[...seen],frames:deltas.length,ms:Math.round(last-start),
   fps:+(1000*deltas.length/(last-start)).toFixed(2),p95ms:+deltas[Math.ceil(deltas.length*.95)-1].toFixed(2)}
 },chapter)
 console.log(b.version(),stats)
 assert.equal(stats.min,500);assert.equal(stats.max,500)
 if(chapter<0)assert.equal(stats.active,stats.frames)
 else assert.deepEqual(stats.skills.sort(),skills[chapter].map(s=>s.id).sort())
}finally{await b.close()}

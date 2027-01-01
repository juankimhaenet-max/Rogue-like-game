// CLI only. All storage, clock and random streams are local to each worker.
import {isMainThread,parentPort,Worker,workerData} from 'node:worker_threads'
import {availableParallelism} from 'node:os'
import {writeFileSync,readFileSync,mkdirSync,existsSync,renameSync} from 'node:fs'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {simulate,styles,variants} from './play.mjs'
import {bundle,baseline} from './engine.mjs'
if(!isMainThread){
 const code=readFileSync(workerData.file,'utf8')
 parentPort.on('message',opts=>{
  const result=simulate(code,opts)
  writeFileSync(opts.output+'.writing',JSON.stringify(result))
  renameSync(opts.output+'.writing',opts.output)
  parentPort.postMessage(result.snapshots.at(-1))
 })
}else{
 const arg=(name,fallback)=>process.argv.find(x=>x.startsWith('--'+name+'='))?.split('=')[1]||fallback
 const out=resolve(arg('out','../tmp/nr-growth/current')),count=Number(arg('seeds','5')),days=Number(arg('days','90'))
 const selected=arg('styles',Object.keys(styles).join(',')).split(',')
 const start=Number(arg('first','1')),workers=Math.max(1,Math.min(availableParallelism(),Number(arg('workers','6'))))
 const stats=arg('stats','balanced')
 if(!Number.isInteger(count)||count<1||!Number.isInteger(workers)||!Number.isInteger(start)||start<1||!['balanced','attack'].includes(stats)||!Number.isInteger(days)||days<=0||!selected.every(k=>Object.hasOwn(styles,k)||Object.hasOwn(variants,k)))throw Error('simulation options')
 mkdirSync(out,{recursive:true})
 const file=resolve(arg('bundle',out+'/engine.cjs'))
 const code=arg('bundle','')?readFileSync(file,'utf8'):await (process.argv.includes('--before')?baseline():bundle())
 const manifest=out+'/run.json',digest=createHash('sha256').update(code)
 for(const key of ['play.mjs','engine.mjs','../mixed-drafts.mjs'])digest.update(readFileSync(new URL(key,import.meta.url)))
 const signature=JSON.stringify({schema:1,days,stats,engine:digest.digest('hex')})
 if((process.argv.includes('--resume')&&!existsSync(manifest))||(existsSync(manifest)&&signature!==readFileSync(manifest,'utf8'))){
  throw Error('Different or missing run fingerprint. Start in a fresh --out folder without --resume.')
 }
 if(!arg('bundle',''))writeFileSync(file,code)
 writeFileSync(manifest,signature)
 const jobs=Array.from({length:count},(_,i)=>selected.map(style=>({style,seed:start+i,days,stats,trace:true,output:out+'/'+style+'-'+(start+i)+'.json'}))).flat().filter(j=>!(process.argv.includes('--resume')&&existsSync(j.output)))
 const startAt=Date.now(),total=jobs.length
 let done=0
 console.log('Simulating',total,'profiles x',days,'days in',out)
 await Promise.all(Array.from({length:Math.min(jobs.length,workers)},()=>new Promise((ok,fail)=>{
  const worker=new Worker(new URL(import.meta.url),{workerData:{file}})
  worker.once('error',fail)
  let current
  const next=()=>{
   current=jobs.shift()
   if(current)worker.postMessage(current)
   else worker.terminate().then(ok)
  }
  worker.on('message',result=>{
   const {style,seed}=current
   console.log(++done+'/'+total,style,seed,result.best,'rounds',result.rounds,'failed',result.failed,'sorties',result.runs,'wins',result.wins)
   next()
  })
  next()
 })))
 console.log('Elapsed seconds',((Date.now()-startAt)/1000).toFixed(1))
}

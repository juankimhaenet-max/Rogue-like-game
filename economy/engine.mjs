// Shared, headless entry to the production domain. No canvas or player storage.
import {createRequire} from 'node:module'
import {existsSync} from 'node:fs'
import {resolve,posix} from 'node:path'
import {execFileSync} from 'node:child_process'
const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
const entries=['game','meta','domain/encounter','application/expedition','domain/training','domain/arsenal','domain/crewAccess','domain/campaign','domain/goals','domain/autoEquip','domain/progression','application/sortie','application/interrupted','infrastructure/profileCodec','domain/sortieBoss','domain/relics','domain/growth','application/betaShop','application/relicDraw','domain/weekly','domain/gearCatalog','domain/bossSkills','domain/pilotGrowth','application/claimGoals','domain/slotUpgrades','domain/outage','domain/gearForge','domain/targetFusion','domain/economy','application/growth','application/growthStore','application/recycle','application/restoration','application/retention','domain/amounts','domain/routeSpecs','domain/gearSpecs','domain/growthMilestones','domain/identity','infrastructure/gameTime']
export const before='4efce9f34c6114d7e793dbd87b9630777fd22d71'
// Bundle the original game at its exact revision without checking it out,
// changing the working tree, or maintaining a second copy of any formula.
export async function baseline(revision=before){
 if(!/^[a-f0-9]{40}$/.test(revision))throw Error('Expected full Git revision')
 const before=revision
 const refs=execFileSync('git',['ls-tree','-r','--name-only',before,'--','src/'],{encoding:'utf8'}).split('\n').filter(s=>/\.(ts|json)$/.test(s))
 const data=execFileSync('git',['cat-file','--batch'],{input:refs.map(f=>before+':'+f+'\n').join(''),maxBuffer:32*1024*1024})
 let at=0
 const files=new Map(refs.map(name=>{
  const nl=data.indexOf(10,at),size=Number(data.toString('utf8',at,nl).split(' ')[2])
  if(!Number.isSafeInteger(size))throw Error('Cannot read '+name)
  const contents=data.subarray(nl+1,nl+1+size);at=nl+2+size
  return [name,contents]
 }))
 const input=entries.filter(f=>files.has('src/'+f+'.ts')).map(f=>"export * from './src/"+f+"'").join(';')
 const code=await build({stdin:{contents:input},bundle:true,write:false,format:'cjs',logLevel:'error',plugins:[{name:'committed-source',setup(ctx){
  ctx.onResolve({filter:/.*/},args=>{
   if(args.path==='./render')return {path:args.path,external:true}
   const p=posix.join(posix.dirname(args.importer||'.'),args.path)
   const file=[p,p+'.ts',p+'/index.ts'].find(key=>files.has(key))
   if(!file)throw Error('Missing '+p+' in '+before)
   return {path:file,namespace:'old'}
  })
  ctx.onLoad({filter:/.*/,namespace:'old'},args=>({contents:files.get(args.path),loader:args.path.endsWith('json')?'json':'ts'}))
 }}]})
 return code.outputFiles[0].text
}
export async function bundle(root=process.cwd()){
 const input=entries.filter(f=>existsSync(resolve(root,'src',f+'.ts'))).map(f=>"export * from './src/"+f+"'").join(';')
 const code=await build({stdin:{contents:input,resolveDir:root},bundle:true,write:false,format:'cjs',external:['./render'],logLevel:'error'})
 return code.outputFiles[0].text
}
export function stream(seed){
 let state=seed
 return ()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
}
export function engine(code,seed=11){
 const mod={exports:{}},rng=Object.create(Math)
 let next=stream(seed),time=Date.UTC(2027,0,3,21) // Mon 06:00 KST. Even three sessions fit a single reward day.
 class Clock extends Date{
  constructor(...args){if(args.length)super(...args);else super(time)}
  static now(){return time}
 }
 rng.random=()=>next()
 new Function('module','require','Math','Date',code)(mod,()=>({}),rng,Clock)
 return Object.assign(mod.exports,{setTime:ms=>time=ms,clock:()=>time,seed:n=>next=stream(n),random:rng.random})
}

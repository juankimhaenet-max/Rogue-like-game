import {createRequire} from 'node:module'
import assert from 'node:assert/strict'

const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
const source=[
 "export {Build,heroes,initial} from './src/meta'",
 "export {compatible,pin} from './src/domain/evolutionGoals'",
 "export {autoKits} from './src/domain/pilotGrowth'",
 "export * from './src/domain/arsenal'",
 "export * from './src/presentation/skillMarks'",
 "export {draftRecipe} from './src/presentation/evolution'"
].join('\n')
const {outputFiles}=await build({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',loader:{'.css':'empty'}})
const model=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const {Build,heroes,initial,compatible,pin,allCombos,comboRank,fieldSkills,skillOffset,
 autoKits,moveMark,skillMark,skillColor,evolvedMark,draftRecipe}=model

const vectors=[
 ...fieldSkills.map((_,i)=>skillMark(i)),
 ...allCombos.map((_,i)=>evolvedMark(i)),
 ...autoKits.flat().map(skill=>moveMark(skill.art))
]
for(const mark of vectors)assert.doesNotMatch(mark,/undefined|NaN|Infinity/)
const images=new Set(vectors.map(svg=>svg.slice(svg.indexOf('>')+1)))
assert.equal(images.size,vectors.length,'every skill should have distinct artwork')

// Exercise the real preview and the real rank thresholds in both orders.
// Seed prerequisites separately, so drop randomness never changes this test.
let cases=0
for(const [id,{a,b,name}] of allCombos.entries()){
 const mark=evolvedMark(id)
 assert.ok(mark.includes('--mark:'+skillColor(a)+';--mix:'+skillColor(b)),name+' palette')
 const pilots=heroes.map((_,i)=>i).filter(h=>compatible(h,id))
 assert.ok(pilots.length,name+' needs an eligible pilot')
 for(const hero of pilots)for(const reverse of [true,false]){
  const profile=initial()
  profile.seconds=30000
  profile.draws.shared.fill(1)
  profile.run.pilot=hero
  profile.run.best=35
  profile.characters=heroes.map(h=>h.name)
  const circuit=new Build(profile,hero,3)
  assert.ok(pin(profile,id),name)
  const prepare=i=>{
   const r=fieldSkills[i].requires
   if(r>=0&&r!==a&&r!==b&&!circuit.rank[r]){prepare(r);assert.ok(circuit.take(r,true))}
  }
  prepare(a);prepare(b)
  if(reverse)assert.ok(circuit.take(b,true))
  for(let n=0;n<comboRank(id)-Number(reverse);n++)assert.ok(circuit.take(a,true))
  const last=reverse?a:b
  const preview=draftRecipe({circuit,hero},last+skillOffset)
  assert.ok(preview?.html.includes('data-pair="'+id+'" data-ready="true"'),name+' should be ready')
  assert.ok(preview.html.includes(mark),name+' should show the result')
  assert.ok(!circuit.evo.has(id)&&circuit.take(last)&&circuit.evo.has(id),name+' should activate')
  cases++
 }
}
console.log('PASS',images.size,'unique icons,',allCombos.length,'recipes,',cases,'pilot/order cases')

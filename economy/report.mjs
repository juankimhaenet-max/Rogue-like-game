// All outputs stay outside the deployed directory. Reports contain aggregate
// test records only, not saved-game payloads, credentials, or personal data.
import {resolve,relative,join} from 'node:path'
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {bundle,engine} from './engine.mjs'
import {calculate,names,currencies,labels} from './analysis.mjs'
import {saveTables} from './exports.mjs'
import {writeup} from './writeup.mjs'

const arg=(key,fallback)=>process.argv.find(s=>s.startsWith('--'+key+'='))?.slice(key.length+3)||fallback
const root=resolve(arg('root','../tmp/nr-growth/study')),out=resolve(arg('out','../output/NeonRush-Growth'))
for(const folder of ['dist','public']){
 const path=relative(resolve(folder),out)
 if(!path||(!path.startsWith('..')&&!path.includes(':')))throw Error('Do not put analysis artifacts in a web build')
}
const m=engine(await bundle()),data=calculate(m,root),r=data.report
const document=writeup(m,r)
if(/\b(?:undefined|NaN|Infinity)\b/.test(document))throw Error('Non-finite report data')
const panel={...r,labels,currencies,names}
delete panel.config;delete panel.migration;delete panel.tail
for(const group of ['short','hours','old','attack']){
 panel[group]={}
 for(const y of Object.values(r[group])){
  const {name,n,days,policy,style,goals,snaps,curve}=y
  panel[group][style]={name,n,days,policy,style,goals,snaps,curve}
 }
}
const html=readFileSync(new URL('dashboard.html',import.meta.url),'utf8')
 .replace('__DATA__',()=>JSON.stringify(panel).replaceAll('<','\\u003c'))
mkdirSync(out,{recursive:true})
saveTables(m,root,out,data)
writeFileSync(join(out,'report.html'),html)
writeFileSync(join(out,'REPORT.md'),document)
if(process.argv.includes('--write-doc'))writeFileSync('ECONOMY_REPORT.md',document)
console.log('Verified',r.cases,'cases,',r.days,'daily balances,',r.rounds,'lobby battles,',r.runs,'sorties,',r.checkedOverlap,'90d overlaps')
console.log('Artifacts:',out)

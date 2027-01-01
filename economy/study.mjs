// One command for the published protocol. No browser, Firebase, or paid services.
import {spawnSync} from 'node:child_process'
import {existsSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {availableParallelism} from 'node:os'
const option=(key,fallback)=>process.argv.find(v=>v.startsWith('--'+key+'='))?.slice(key.length+3)||fallback
const root=resolve(option('root','../tmp/nr-growth/study'))
const limit=Math.max(1,Math.min(Number(option('workers','8')),availableParallelism()))
const run=(script,args)=>{
 const r=spawnSync(process.execPath,['economy/'+script+'.mjs',...args],{stdio:'inherit'})
 if(r.error)throw r.error
 if(r.status!==0)throw Error(script+' exited '+r.status)
}
mkdirSync(root,{recursive:true})
const cohorts=[
 ['main',90,16,'idle,mixed,casual,active,ad,monthly,pass,package'],
 ['old',14,16,'idle,mixed','--before'],
 ['attack',30,8,'idle,mixed','--stats=attack'],
 ['hours',30,8,'hourone,hourtwo,hourfour,houreight'],
 ['short',180,8,'short,shortmixed,shortmember,unattended'],
 ['tail',540,6,'idle,mixed']
]
for(const [name,days,seeds,styles,mode] of cohorts){
 const folder=resolve(root,name)
 const args=['--days='+days,'--seeds='+seeds,'--styles='+styles,'--workers='+limit,'--out='+folder]
 if(mode)args.push(mode)
 if(existsSync(resolve(folder,'run.json')))args.push('--resume')
 run('lab',args)
}
run('migration',[root])
run('controls',[resolve(root,'main')])
if(!process.argv.includes('--no-report'))run('report',['--root='+root,...process.argv.slice(2).filter(s=>s.startsWith('--out='))])

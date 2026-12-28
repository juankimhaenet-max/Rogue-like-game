import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const {build}=createRequire(require.resolve('vite'))('esbuild')
const code=await build({stdin:{contents:"export * from './src/meta';export * from './src/game'",resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
new Function('module','require',code.outputFiles[0].text)(mod,()=>({}))
const m=mod.exports
for(const max of [false,true])for(const h of process.argv[2]?[0,1,2,3,4,5,6,7]:[0]){
 let seed=42
 Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const p=m.initial()
 if(max){
 p.up.fill(5);p.tree=m.talents.map(x=>x.max)
 p.crew.forEach(c=>Object.assign(c,{lv:20,star:7,awake:2}))
 p.vault.forEach(v=>Object.assign(v,{lv:5,rank:4}));p.active=[0,1,2]
 for(let j=0;j<8;j++){let x=m.give(p,j*6+[2,1,4,0,1,2,5,4][h],6);x.lv=35;p.load[j]=x.uid}
 }
 const stage=Number(process.argv[3]||0)
 const g=new m.Game(p.up,()=>{},h,stage,p)
 g.auto=true
 let start=performance.now()
 for(let i=0;i<=60*420+1&&!g.won&&!g.timedOut&&g.hp>0;i++)g.tick(1/60,Math.cos(g.t*.6),Math.sin(g.t*.6))
 console.log(JSON.stringify({h,stage,max,t:Math.round(g.t),won:g.won,kills:g.kills,hp:g.max,lv:g.lv,skills:g.circuit.evo.size,ms:Math.round(performance.now()-start)}))
}

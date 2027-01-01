import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const {build}=createRequire(require.resolve('vite'))('esbuild')
const source=await build({entryPoints:['src/game.ts'],bundle:true,write:false,format:'cjs',external:['./render']})
let mod={exports:{}},seed=42
Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
new Function('module','require',source.outputFiles[0].text)(mod,()=>({}))
const {Game}=mod.exports
const g=new Game(process.argv[5]?Array(6).fill(5):[0,0,0,0,0,0],()=>{},+process.argv[2]||0,+process.argv[3]||0)
g.auto=true;g.god=process.argv[4]!=="normal"
for(let i=1;i<=60*g.timeLimit&&!g.timedOut&&!g.won&&g.hp>0;i++){
 g.tick(1/60,Math.cos(g.t*.6),Math.sin(g.t*.6))
 if(i%18000===0)console.log(i/3600,g.kills,g.lv,g.gold,g.levels.join(''),g.enemies.length)
}
console.log('end',g.t,g.won,g.kills,g.lv,g.hp,g.boss?.hp,g.evolutions)



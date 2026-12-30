import {createRequire} from 'node:module'
const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
// The authoritative simulation has no DOM, Pixi or media dependencies.
await build({
 entryPoints:['src/application/league.ts'],bundle:true,platform:'node',format:'esm',target:'node22',
 outfile:'server/replay.bundle.mjs',
 plugins:[{name:'headless',setup(b){
  b.onResolve({filter:/^\.\/render$/},()=>({path:'render',namespace:'headless'}))
  b.onLoad({filter:/.*/,namespace:'headless'},()=>({
   contents:'module.exports={}',loader:'js'
  }))
 }}]
})

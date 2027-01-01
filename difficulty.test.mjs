import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
const require=createRequire(import.meta.url)
const {build}=createRequire(require.resolve('vite'))('esbuild')
const code=await build({stdin:{contents:"export * from './src/meta';export * from './src/domain/campaign';export * from './src/domain/encounter';export * from './src/domain/economy';export * from './src/application/expedition'",resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
new Function('module','require',code.outputFiles[0].text)(mod,()=>({}))
const m=mod.exports,s=m.initial(),r=s.run
let seed=73
Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
r.xp=1e8
s.up.fill(7500)
s.smith.levels.fill(45)
s.crew[r.pilot].lv=20;s.armory.levels[r.pilot]=30
for(let i=0;i<8;i++)s.load[i]=m.give(s,i*6,8).uid
for(let d=0;d<5;d++){
 assert(m.travel(r,d,1))
 assert(!m.travel(r,d,2))
 assert(!m.travel(r,d+1,1))
 for(let i=0;i<80000&&r.cleared<300&&!r.stuck;i++){
  if(s.up.length>6&&s.up.length<10||s.up.at(-1)===0)s.up=s.up.map((_,j)=>Math.min(7500,m.statRules.max[j]))
  m.advance(s,.25)
 }
 console.log(d,r.cleared,r.best,r.stuck)
 assert.equal(r.cleared,300)
 assert.equal(r.best,300*(d+1))
 assert.equal(m.encounter(s),undefined)
 assert.deepEqual(m.migrate(JSON.stringify(s)).run,r)
}
assert(!m.travel(r,5,1))
assert(!m.travel(r,0,301))
assert(m.rebirth(r))
assert(m.travel(r,4,240))
assert(!m.rebirth(r))
assert(m.travel(r,0,5))
const core=s.core,best=r.best
for(let i=0;i<60&&r.cleared===4;i++)m.advance(s,.1)
assert.equal(r.cleared,5)
assert.equal(r.best,best)
assert.equal(s.core,core)
assert.equal(m.sector(r).n,6)
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true})
 p.setDefaultTimeout(4000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(process.env.URL||pathToFileURL('Afterglow.html').href)
 await p.evaluate(()=>localStorage.ag1=JSON.stringify({run:{cleared:300,best:300}}))
 await p.reload()
 const map=()=>p.locator('.map-open').tap()
 const node=n=>p.locator('[data-node="'+n+'"]')
 const state=()=>p.evaluate(()=>JSON.parse(localStorage.ag1).run)
 await map()
 await p.locator('[data-d="1"]').tap()
 assert(await p.locator('[data-d="2"]').isDisabled())
 assert(await node(2).isDisabled())
 await p.screenshot({path:'reports/map-normal.png'})
 await node(1).tap()
 assert.equal((await state()).difficulty,1)
 await map()
 await p.locator('[data-d="0"]').tap()
 await p.locator('.map-title select').selectOption('2')
 await node(90).tap()
 assert.equal((await state()).cleared,89)
 await map()
 await node(89).tap()
 assert.equal((await state()).cleared,88)
 await p.reload()
 await map()
 assert.equal(await node(89).getAttribute('data-state'),'현재')
 assert.equal((await state()).best,300)
 await p.locator('.frontier').tap()
 assert.equal((await state()).difficulty,1)
 assert.deepEqual(errors,[])
 console.log('Legacy save, map travel, frontier and difficulty locks passed',p.url())
}finally{await b.close()}

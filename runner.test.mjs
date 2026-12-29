import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.setDefaultTimeout(5000)
await p.goto(process.env.URL||pathToFileURL('Afterglow.html').href)
for(let i=0;i<3;i++){
 await p.evaluate(i=>localStorage.ag1=JSON.stringify({characters:['민수','지우','소미'],run:{pilot:i}}),i)
 await p.reload()
 const actor=p.locator('.pilot-unit.animated')
 await actor.waitFor()
 const start=await actor.boundingBox()
 await p.locator('.city-run').screenshot({path:'reports/run'+i+'.png'})
 // A short weapon contact can fall entirely between selector polling intervals.
 await p.waitForFunction(()=>document.querySelector('.pilot-unit.animated')?.dataset.motion==='strike')
 await p.locator('.city-run').screenshot({path:'reports/hit'+i+'.png'})
 assert((await actor.boundingBox()).x>start.x)
}
assert.deepEqual(errors,[])
}finally{await b.close()}

import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
p.setDefaultTimeout(3000)
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
await p.goto(process.env.URL||pathToFileURL('Afterglow.html').href)
const bar=p.locator('.town-dock'),key=bar.locator('.center-key')
const tap=i=>bar.locator('button').nth(i).tap()
await key.waitFor()
for(const [width,height] of [[390,844],[320,568],[430,932]]){
 await p.setViewportSize({width,height})
 await p.getByRole('button',{name:'작전 기록'}).tap()
 await tap(0)
 const box=await bar.boundingBox()
 assert(await bar.locator("button").nth(4).isEnabled())
 for(const i of [0,1,2,4,5,6]){
  await tap(i)
  assert.equal(await key.innerText(),'전투')
  assert.equal(await bar.locator('button').nth(i).getAttribute('aria-current'),'page')
  assert.deepEqual(await bar.boundingBox(),box)
  assert(await bar.locator('button').evaluateAll(bs=>bs.every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))})))
  if(width===390&&i===1)await p.screenshot({path:'reports/dock-team.png'})
 }
 await tap(2)
 await p.locator('.gear-hero').tap()
 await tap(3)
 assert.equal(await key.innerText(),'시작')
 await tap(3)
 await p.locator('#heroes').waitFor()
 await tap(3)
 assert.equal(await key.innerText(),'시작')
}
assert.deepEqual(errors,[])
}finally{await browser.close()}

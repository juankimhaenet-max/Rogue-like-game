import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
p.setDefaultTimeout(2500)
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
await p.goto(pathToFileURL('Afterglow.html').href)
await p.getByRole('button',{name:'게스트로 시작',exact:true}).click()
const open=()=>p.getByRole('button',{name:'유물',exact:true}).tap()
await open()
assert(await p.locator('.collection svg').evaluateAll(all=>all.every(e=>e.getBBox().width>20)))
await p.screenshot({path:'reports/vault.png'})
assert.equal(await p.locator('.collection svg').count(),30)
await p.locator('[data-id="29"]').tap()
await p.locator('[data-do="goal"]').tap()
await p.reload()
await open()
assert.equal(await p.locator('.collection .selected').getAttribute('data-id'),'29')
await p.setViewportSize({width:320,height:568})
await p.screenshot({path:'reports/vault-small.png'})
assert(await p.locator('.vault article').evaluate(a=>a.scrollWidth<=a.clientWidth))
assert.deepEqual(errors,[])
}finally{await b.close()}
